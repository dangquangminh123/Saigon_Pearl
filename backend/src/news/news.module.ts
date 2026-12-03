import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AdminSessionGuard, OriginCsrfGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeFacebookPostUrl } from './facebook-url.util';

export class CreateFacebookPostDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Vui lòng nhập tiêu đề bài viết.' })
  @MinLength(1, { message: 'Tiêu đề bài viết không được để trống.' })
  @MaxLength(200, { message: 'Tiêu đề bài viết tối đa 200 ký tự.' })
  title: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Vui lòng nhập đường dẫn bài viết Facebook.' })
  @MinLength(12, { message: 'Đường dẫn Facebook quá ngắn.' })
  @MaxLength(1024, { message: 'Đường dẫn Facebook tối đa 1024 ký tự.' })
  facebookUrl: string;
}

export class UpdateFacebookPostDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Tiêu đề bài viết không hợp lệ.' })
  @MinLength(1, { message: 'Tiêu đề bài viết không được để trống.' })
  @MaxLength(200, { message: 'Tiêu đề bài viết tối đa 200 ký tự.' })
  title?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Đường dẫn Facebook không hợp lệ.' })
  @MinLength(12, { message: 'Đường dẫn Facebook quá ngắn.' })
  @MaxLength(1024, { message: 'Đường dẫn Facebook tối đa 1024 ký tự.' })
  facebookUrl?: string;
}

export interface FacebookPostPublicDto {
  id: string;
  title: string;
  facebookUrl: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(row: {
    id: string;
    title: string;
    facebookUrl: string;
    createdAt: Date;
    updatedAt: Date;
  }): FacebookPostPublicDto {
    return {
      id: row.id,
      title: row.title,
      facebookUrl: row.facebookUrl,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async listPosts(): Promise<FacebookPostPublicDto[]> {
    const rows = await this.prisma.facebookPost.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    return rows.map((row) => this.toDto(row));
  }

  async createPost(dto: CreateFacebookPostDto): Promise<FacebookPostPublicDto> {
    const { cleanDisplayUrl, normalizedUrl } = normalizeFacebookPostUrl(dto.facebookUrl);
    try {
      const created = await this.prisma.facebookPost.create({
        data: {
          title: dto.title.trim(),
          facebookUrl: cleanDisplayUrl,
          normalizedUrl,
        },
      });
      return this.toDto(created);
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002') {
        throw new ConflictException({
          error: 'DUPLICATE_FACEBOOK_URL',
          message: 'Bài viết Facebook này đã có trong danh sách.',
        });
      }
      throw err;
    }
  }

  async updatePost(id: string, dto: UpdateFacebookPostDto): Promise<FacebookPostPublicDto> {
    const existing = await this.prisma.facebookPost.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({
        error: 'POST_NOT_FOUND',
        message: 'Không tìm thấy bài viết cần chỉnh sửa.',
      });
    }

    const nextTitle = dto.title !== undefined ? dto.title.trim() : existing.title;
    const urlUpdate =
      dto.facebookUrl !== undefined ? normalizeFacebookPostUrl(dto.facebookUrl) : null;

    try {
      const updated = await this.prisma.facebookPost.update({
        where: { id },
        data: {
          title: nextTitle,
          ...(urlUpdate
            ? {
                facebookUrl: urlUpdate.cleanDisplayUrl,
                normalizedUrl: urlUpdate.normalizedUrl,
              }
            : {}),
        },
      });
      return this.toDto(updated);
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002') {
        throw new ConflictException({
          error: 'DUPLICATE_FACEBOOK_URL',
          message: 'Đường dẫn Facebook này đã trùng với một bài viết khác.',
        });
      }
      throw err;
    }
  }

  async deletePost(id: string): Promise<void> {
    const existing = await this.prisma.facebookPost.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({
        error: 'POST_NOT_FOUND',
        message: 'Bài viết không tồn tại hoặc đã được xóa trước đó.',
      });
    }
    await this.prisma.facebookPost.delete({ where: { id } });
  }
}

@Controller('public/news')
export class PublicNewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  async listPublicNews() {
    const items = await this.newsService.listPosts();
    return { ok: true, items };
  }
}

@Controller('admin/news')
@UseGuards(AdminSessionGuard)
export class AdminNewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  async listAdminNews() {
    const items = await this.newsService.listPosts();
    return { ok: true, items };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OriginCsrfGuard)
  async create(@Body() dto: CreateFacebookPostDto) {
    const item = await this.newsService.createPost(dto);
    return { ok: true, item };
  }

  @Patch(':id')
  @UseGuards(OriginCsrfGuard)
  async update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateFacebookPostDto,
  ) {
    const item = await this.newsService.updatePost(id, dto);
    return { ok: true, item };
  }

  @Delete(':id')
  @UseGuards(OriginCsrfGuard)
  async remove(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    await this.newsService.deletePost(id);
    return { ok: true };
  }
}

@Module({
  controllers: [PublicNewsController, AdminNewsController],
  providers: [NewsService],
  exports: [NewsService],
})
export class NewsModule {}
