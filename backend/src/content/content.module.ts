import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { IsInt, IsObject, Min } from 'class-validator';
import { AdminSessionGuard, OriginCsrfGuard } from '../auth/auth.guards';
import { MediaModule, MediaService } from '../media/media.module';
import { PrismaService } from '../prisma/prisma.service';
import { PAGE_SCHEMAS, type PageSectionSchema } from './home-sections.schema';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class UpdateSectionSlotsDto {
  @IsInt({ message: 'Phiên bản section (version) phải là số nguyên.' })
  @Min(0, { message: 'Phiên bản section không hợp lệ.' })
  version: number;

  @IsObject({ message: 'Danh sách vị trí ảnh (slots) phải là một object.' })
  slots: Record<string, string | null>;
}

export interface AdminSectionSlotDto {
  slotKey: string;
  labelVi: string;
  labelEn: string;
  hintVi: string;
  defaultUrl: string;
  mediaId: string | null;
  customUrl: string | null;
  effectiveUrl: string;
}

export interface AdminSectionDto {
  sectionKey: string;
  titleVi: string;
  descriptionVi: string;
  version: number;
  updatedAt: string | null;
  slots: AdminSectionSlotDto[];
}

export interface PublicPageContentDto {
  pageKey: string;
  sections: Record<
    string,
    {
      version: number;
      slots: Record<string, string>;
    }
  >;
}

@Injectable()
export class ContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaService: MediaService,
  ) {}

  private getPageSchemaOrThrow(pageKey: string): readonly PageSectionSchema[] {
    const schema = PAGE_SCHEMAS[pageKey];
    if (!schema) {
      throw new NotFoundException({
        error: 'PAGE_NOT_SUPPORTED',
        message: `Trang "${pageKey}" không nằm trong danh mục quản lý nội dung động.`,
      });
    }
    return schema;
  }

  async getPublicPageContent(pageKey: string): Promise<PublicPageContentDto> {
    const schema = this.getPageSchemaOrThrow(pageKey);
    const dbSections = await this.prisma.siteSection.findMany({
      where: { pageKey },
      include: {
        mediaSlots: {
          include: { media: true },
        },
      },
    });

    const byKey = new Map(dbSections.map((s) => [s.sectionKey, s]));
    const sectionsOut: PublicPageContentDto['sections'] = {};

    for (const secDef of schema) {
      const dbRow = byKey.get(secDef.sectionKey);
      const slotMap = new Map(
        (dbRow?.mediaSlots ?? [])
          .filter((link) => link.media.state === 'READY')
          .map((link) => [
            link.slotKey,
            this.mediaService.buildPublicUrl(link.media.bucket, link.media.objectKey),
          ]),
      );

      const slotsResolved: Record<string, string> = {};
      for (const slotDef of secDef.slots) {
        slotsResolved[slotDef.slotKey] = slotMap.get(slotDef.slotKey) ?? slotDef.defaultUrl;
      }

      sectionsOut[secDef.sectionKey] = {
        version: dbRow?.version ?? 0,
        slots: slotsResolved,
      };
    }

    return {
      pageKey,
      sections: sectionsOut,
    };
  }

  async getAdminPageContent(pageKey: string): Promise<{ pageKey: string; sections: AdminSectionDto[] }> {
    const schema = this.getPageSchemaOrThrow(pageKey);
    const dbSections = await this.prisma.siteSection.findMany({
      where: { pageKey },
      include: {
        mediaSlots: {
          include: { media: true },
        },
      },
    });

    const byKey = new Map(dbSections.map((s) => [s.sectionKey, s]));

    const sections: AdminSectionDto[] = schema.map((secDef) => {
      const dbRow = byKey.get(secDef.sectionKey);
      const linkBySlot = new Map(
        (dbRow?.mediaSlots ?? [])
          .filter((link) => link.media.state === 'READY')
          .map((link) => [link.slotKey, link]),
      );

      return {
        sectionKey: secDef.sectionKey,
        titleVi: secDef.titleVi,
        descriptionVi: secDef.descriptionVi,
        version: dbRow?.version ?? 0,
        updatedAt: dbRow ? dbRow.updatedAt.toISOString() : null,
        slots: secDef.slots.map((slotDef) => {
          const link = linkBySlot.get(slotDef.slotKey);
          const customUrl = link
            ? this.mediaService.buildPublicUrl(link.media.bucket, link.media.objectKey)
            : null;
          return {
            slotKey: slotDef.slotKey,
            labelVi: slotDef.labelVi,
            labelEn: slotDef.labelEn,
            hintVi: slotDef.hintVi,
            defaultUrl: slotDef.defaultUrl,
            mediaId: link?.mediaId ?? null,
            customUrl,
            effectiveUrl: customUrl ?? slotDef.defaultUrl,
          };
        }),
      };
    });

    return { pageKey, sections };
  }

  async updateSectionSlots(
    pageKey: string,
    sectionKey: string,
    dto: UpdateSectionSlotsDto,
  ): Promise<AdminSectionDto> {
    const pageSchema = this.getPageSchemaOrThrow(pageKey);
    const secDef = pageSchema.find((s) => s.sectionKey === sectionKey);
    if (!secDef) {
      throw new NotFoundException({
        error: 'SECTION_NOT_FOUND',
        message: `Không tìm thấy khu vực "${sectionKey}" trên trang "${pageKey}".`,
      });
    }

    const allowedSlots = new Set(secDef.slots.map((s) => s.slotKey));
    const incomingEntries = Object.entries(dto.slots ?? {});
    if (incomingEntries.length > secDef.slots.length) {
      throw new BadRequestException({
        error: 'INVALID_SECTION_SLOTS',
        message: 'Số lượng vị trí ảnh vượt quá cấu hình cho phép của khu vực.',
      });
    }

    const desiredBindings = new Map<string, string | null>();
    for (const [slotKey, mediaId] of incomingEntries) {
      if (!allowedSlots.has(slotKey)) {
        throw new BadRequestException({
          error: 'UNKNOWN_SLOT_KEY',
          message: `Vị trí ảnh "${slotKey}" không hợp lệ cho khu vực "${sectionKey}".`,
        });
      }
      if (mediaId !== null && (typeof mediaId !== 'string' || !UUID_V4_REGEX.test(mediaId))) {
        throw new BadRequestException({
          error: 'INVALID_MEDIA_ID',
          message: `Mã ảnh cho vị trí "${slotKey}" không đúng định dạng UUID.`,
        });
      }
      desiredBindings.set(slotKey, mediaId);
    }

    const requestedMediaIds = Array.from(
      new Set(Array.from(desiredBindings.values()).filter((v): v is string => v !== null)),
    );

    await this.prisma.$transaction(async (tx) => {
      if (requestedMediaIds.length > 0) {
        const readyAssets = await tx.mediaAsset.findMany({
          where: {
            id: { in: requestedMediaIds },
            state: 'READY',
          },
          select: { id: true },
        });
        if (readyAssets.length !== requestedMediaIds.length) {
          throw new BadRequestException({
            error: 'MEDIA_NOT_READY',
            message: 'Một hoặc nhiều hình ảnh được chọn không tồn tại hoặc chưa sẵn sàng.',
          });
        }
      }

      const existing = await tx.siteSection.findUnique({
        where: {
          pageKey_sectionKey: { pageKey, sectionKey },
        },
        include: { mediaSlots: true },
      });

      let sectionId: string;
      if (!existing) {
        if (dto.version !== 0) {
          throw new ConflictException({
            error: 'VERSION_CONFLICT',
            message: 'Phiên bản khu vực không khớp. Vui lòng tải lại trang trước khi lưu.',
          });
        }
        try {
          const created = await tx.siteSection.create({
            data: {
              pageKey,
              sectionKey,
              contentVi: {},
              contentEn: {},
              version: 1,
            },
          });
          sectionId = created.id;
        } catch (err: unknown) {
          if (typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002') {
            throw new ConflictException({
              error: 'VERSION_CONFLICT',
              message: 'Khu vực này vừa được cập nhật đồng thời. Vui lòng tải lại trang.',
            });
          }
          throw err;
        }
      } else {
        const casResult = await tx.siteSection.updateMany({
          where: {
            id: existing.id,
            version: dto.version,
          },
          data: {
            version: { increment: 1 },
            updatedAt: new Date(),
          },
        });

        if (casResult.count === 0) {
          throw new ConflictException({
            error: 'VERSION_CONFLICT',
            message: 'Nội dung vừa được quản trị viên khác lưu trước đó. Vui lòng tải lại trang.',
          });
        }
        sectionId = existing.id;
      }

      // Apply partial or full slot updates cleanly
      for (const [slotKey, mediaId] of desiredBindings.entries()) {
        if (mediaId === null) {
          await tx.sectionMedia.deleteMany({
            where: { sectionId, slotKey },
          });
        } else {
          await tx.sectionMedia.upsert({
            where: {
              sectionId_slotKey: { sectionId, slotKey },
            },
            create: {
              sectionId,
              slotKey,
              mediaId,
            },
            update: {
              mediaId,
            },
          });
        }
      }
    });

    const refreshed = await this.getAdminPageContent(pageKey);
    return refreshed.sections.find((s) => s.sectionKey === sectionKey)!;
  }
}

@Controller('public/content')
export class PublicContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get(':pageKey')
  async getPage(@Param('pageKey') pageKey: string) {
    const data = await this.contentService.getPublicPageContent(pageKey);
    return { ok: true, ...data };
  }
}

@Controller('admin/content')
@UseGuards(AdminSessionGuard)
export class AdminContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get(':pageKey')
  async getAdminPage(@Param('pageKey') pageKey: string) {
    const data = await this.contentService.getAdminPageContent(pageKey);
    return { ok: true, ...data };
  }

  @Patch(':pageKey/:sectionKey')
  @UseGuards(OriginCsrfGuard)
  async updateSection(
    @Param('pageKey') pageKey: string,
    @Param('sectionKey') sectionKey: string,
    @Body() dto: UpdateSectionSlotsDto,
  ) {
    const section = await this.contentService.updateSectionSlots(pageKey, sectionKey, dto);
    return { ok: true, section };
  }
}

@Module({
  imports: [MediaModule],
  controllers: [PublicContentController, AdminContentController],
  providers: [ContentService],
})
export class ContentModule {}
