import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { AdminSessionGuard, OriginCsrfGuard } from '../auth/auth.guards';
import { RateLimit, RateLimitGuard } from '../common/guards/rate-limit.guard';
import { APP_ENV_CONFIG, type AppEnvConfig } from '../config/env.config';
import { PrismaService } from '../prisma/prisma.service';
import { MAX_UPLOAD_BYTES, validateAndNormalizeImage } from './image-processor';
import {
  LocalDevDiskStorageAdapter,
  STORAGE_ADAPTER,
  SupabaseStorageAdapter,
  type ObjectStorageAdapter,
} from './storage.adapter';

export class UploadMediaMetaDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : undefined))
  @IsString()
  @MaxLength(240, { message: 'Mô tả ảnh (alt text) tối đa 240 ký tự.' })
  altText?: string;
}

export interface MediaAssetDto {
  id: string;
  url: string;
  objectKey: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  altText: string | null;
  inUseCount: number;
  createdAt: string;
}

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_ADAPTER) private readonly storage: ObjectStorageAdapter,
  ) {}

  buildPublicUrl(bucket: string, objectKey: string): string {
    return this.storage.getPublicUrl(bucket, objectKey);
  }

  async listReadyAssets(): Promise<MediaAssetDto[]> {
    const assets = await this.prisma.mediaAsset.findMany({
      where: { state: 'READY' },
      include: {
        _count: {
          select: { sectionLinks: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 200,
    });

    return assets.map((asset) => ({
      id: asset.id,
      url: this.storage.getPublicUrl(asset.bucket, asset.objectKey),
      objectKey: asset.objectKey,
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
      width: asset.width,
      height: asset.height,
      altText: asset.altText,
      inUseCount: asset._count.sectionLinks,
      createdAt: asset.createdAt.toISOString(),
    }));
  }

  async uploadImage(fileBuffer: Buffer | undefined, altText?: string): Promise<MediaAssetDto> {
    const processed = await validateAndNormalizeImage(fileBuffer);

    const now = new Date();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const id = randomUUID();
    const objectKey = `images/${year}/${month}/${id}.webp`;

    const pending = await this.prisma.mediaAsset.create({
      data: {
        id,
        bucket: this.storage.bucket,
        objectKey,
        mimeType: processed.mimeType,
        sizeBytes: processed.sizeBytes,
        width: processed.width,
        height: processed.height,
        altText: altText && altText.length > 0 ? altText : null,
        state: 'PENDING',
      },
    });

    try {
      await this.storage.uploadObject({
        objectKey,
        buffer: processed.buffer,
        contentType: processed.mimeType,
      });
    } catch (uploadErr) {
      await this.prisma.mediaAsset
        .update({
          where: { id: pending.id },
          data: { state: 'FAILED' },
        })
        .catch(() => undefined);
      throw uploadErr;
    }

    const ready = await this.prisma.mediaAsset.update({
      where: { id: pending.id },
      data: { state: 'READY' },
    });

    return {
      id: ready.id,
      url: this.storage.getPublicUrl(ready.bucket, ready.objectKey),
      objectKey: ready.objectKey,
      mimeType: ready.mimeType,
      sizeBytes: ready.sizeBytes,
      width: ready.width,
      height: ready.height,
      altText: ready.altText,
      inUseCount: 0,
      createdAt: ready.createdAt.toISOString(),
    };
  }

  async deleteMediaAsset(id: string): Promise<void> {
    const target = await this.prisma.$transaction(async (tx) => {
      const asset = await tx.mediaAsset.findUnique({
        where: { id },
        include: {
          _count: {
            select: { sectionLinks: true },
          },
        },
      });

      if (!asset || asset.state === 'FAILED') {
        throw new NotFoundException({
          error: 'MEDIA_NOT_FOUND',
          message: 'Không tìm thấy hình ảnh cần xóa.',
        });
      }

      if (asset._count.sectionLinks > 0) {
        throw new ConflictException({
          error: 'MEDIA_IN_USE',
          message:
            'Ảnh này đang được hiển thị trên Trang chủ nên không thể xóa. Vui lòng đổi sang ảnh khác hoặc khôi phục mặc định trước.',
        });
      }

      await tx.mediaAsset.update({
        where: { id },
        data: { state: 'DELETING' },
      });

      return asset;
    });

    // Delete object from Storage first; if Storage fails, row stays DELETING for safe reconciliation retry
    await this.storage.deleteObject(target.objectKey);

    await this.prisma.mediaAsset.delete({
      where: { id: target.id },
    });
  }
}

@Controller('admin/media')
@UseGuards(AdminSessionGuard)
export class AdminMediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  async list() {
    const items = await this.mediaService.listReadyAssets();
    return { ok: true, items };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OriginCsrfGuard, RateLimitGuard)
  @RateLimit({ keyPrefix: 'media_upload', limit: 20, windowMs: 5 * 60 * 1000 })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: MAX_UPLOAD_BYTES,
        files: 1,
      },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() meta: UploadMediaMetaDto,
  ) {
    const item = await this.mediaService.uploadImage(file?.buffer, meta.altText);
    return { ok: true, item };
  }

  @Delete(':id')
  @UseGuards(OriginCsrfGuard)
  async remove(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    await this.mediaService.deleteMediaAsset(id);
    return { ok: true };
  }
}

@Controller('public/local-media')
export class PublicLocalMediaController {
  private readonly rootDir = path.resolve(process.cwd(), '.local-storage');

  constructor(@Inject(APP_ENV_CONFIG) private readonly env: AppEnvConfig) {}

  @Get('images/:year/:month/:fileName')
  async serveLocalWebp(
    @Param('year') year: string,
    @Param('month') month: string,
    @Param('fileName') fileName: string,
    @Res() res: Response,
  ) {
    if (this.env.isProduction) {
      throw new NotFoundException();
    }

    if (
      !/^\d{4}$/.test(year) ||
      !/^\d{2}$/.test(month) ||
      !/^[0-9a-f-]{36}\.webp$/i.test(fileName)
    ) {
      throw new NotFoundException();
    }

    const fullPath = path.resolve(this.rootDir, 'images', year, month, fileName);
    if (!fullPath.startsWith(this.rootDir + path.sep)) {
      throw new NotFoundException();
    }

    let buf: Buffer;
    try {
      buf = await fs.readFile(fullPath);
    } catch {
      throw new NotFoundException();
    }

    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.status(HttpStatus.OK).send(buf);
  }
}

@Module({
  controllers: [AdminMediaController, PublicLocalMediaController],
  providers: [
    MediaService,
    {
      provide: STORAGE_ADAPTER,
      inject: [APP_ENV_CONFIG],
      useFactory: (env: AppEnvConfig): ObjectStorageAdapter => {
        if (!env.isProduction && (!env.supabaseUrl || !env.supabaseServiceRoleKey)) {
          return new LocalDevDiskStorageAdapter(env.storageBucket);
        }
        return new SupabaseStorageAdapter(env);
      },
    },
  ],
  exports: [MediaService, STORAGE_ADAPTER],
})
export class MediaModule {}
