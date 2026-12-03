import { BadRequestException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import sharp, { type Metadata } from 'sharp';

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MiB
const MAX_DIMENSION_PX = 6000;
const MIN_DIMENSION_PX = 16;
const TARGET_MAX_EDGE_PX = 1920;

export interface ProcessedWebpImage {
  buffer: Buffer;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: 'image/webp';
}

function hasSupportedMagicBytes(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return true;
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return true;
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  return false;
}

export async function validateAndNormalizeImage(inputBuffer: Buffer | undefined): Promise<ProcessedWebpImage> {
  if (!inputBuffer || inputBuffer.length === 0) {
    throw new BadRequestException({
      error: 'EMPTY_FILE',
      message: 'Vui lòng chọn một tệp hình ảnh để tải lên.',
    });
  }

  if (inputBuffer.length > MAX_UPLOAD_BYTES) {
    throw new PayloadTooLargeException({
      error: 'FILE_TOO_LARGE',
      message: 'Ảnh tải lên vượt quá giới hạn 3 MiB.',
    });
  }

  if (!hasSupportedMagicBytes(inputBuffer)) {
    throw new UnsupportedMediaTypeException({
      error: 'UNSUPPORTED_IMAGE_FORMAT',
      message: 'Chỉ chấp nhận tệp ảnh tĩnh định dạng JPG, PNG hoặc WebP hợp lệ.',
    });
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(inputBuffer, {
      failOn: 'error',
      limitInputPixels: MAX_DIMENSION_PX * MAX_DIMENSION_PX,
      animated: false,
    }).metadata();
  } catch {
    throw new UnsupportedMediaTypeException({
      error: 'CORRUPTED_IMAGE',
      message: 'Tệp hình ảnh bị hỏng hoặc không thể giải mã an toàn.',
    });
  }

  if (!metadata.format || !['jpeg', 'png', 'webp'].includes(metadata.format)) {
    throw new UnsupportedMediaTypeException({
      error: 'UNSUPPORTED_IMAGE_FORMAT',
      message: 'Định dạng ảnh không nằm trong danh sách hỗ trợ (JPG, PNG, WebP).',
    });
  }

  if ((metadata.pages ?? 1) > 1) {
    throw new UnsupportedMediaTypeException({
      error: 'ANIMATED_IMAGE_REJECTED',
      message: 'Không hỗ trợ ảnh động; vui lòng chọn ảnh tĩnh.',
    });
  }

  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (
    width < MIN_DIMENSION_PX ||
    height < MIN_DIMENSION_PX ||
    width > MAX_DIMENSION_PX ||
    height > MAX_DIMENSION_PX
  ) {
    throw new BadRequestException({
      error: 'INVALID_IMAGE_DIMENSIONS',
      message: `Kích thước ảnh phải từ ${MIN_DIMENSION_PX}px đến ${MAX_DIMENSION_PX}px mỗi chiều.`,
    });
  }

  // Auto-rotate from EXIF orientation, resize within 1920px, strip ALL EXIF/GPS metadata, encode WebP
  const { data, info } = await sharp(inputBuffer, {
    failOn: 'error',
    limitInputPixels: MAX_DIMENSION_PX * MAX_DIMENSION_PX,
    animated: false,
  })
    .rotate()
    .resize({
      width: TARGET_MAX_EDGE_PX,
      height: TARGET_MAX_EDGE_PX,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 84, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  return {
    buffer: data,
    width: info.width,
    height: info.height,
    sizeBytes: data.length,
    mimeType: 'image/webp',
  };
}
