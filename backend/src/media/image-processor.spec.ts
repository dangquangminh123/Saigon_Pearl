import { BadRequestException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import sharp from 'sharp';
import { MAX_UPLOAD_BYTES, validateAndNormalizeImage } from './image-processor';

describe('validateAndNormalizeImage', () => {
  it('validates a real PNG, strips metadata, and converts to WebP', async () => {
    const pngBuffer = await sharp({
      create: {
        width: 320,
        height: 240,
        channels: 3,
        background: { r: 220, g: 229, b: 215 },
      },
    })
      .png()
      .toBuffer();

    const result = await validateAndNormalizeImage(pngBuffer);
    expect(result.mimeType).toBe('image/webp');
    expect(result.width).toBe(320);
    expect(result.height).toBe(240);
    expect(result.sizeBytes).toBeGreaterThan(0);
  });

  it('rejects SVG, spoofed magic bytes, empty buffers, tiny images, and oversized buffers', async () => {
    await expect(validateAndNormalizeImage(undefined)).rejects.toThrow(BadRequestException);

    const svgPayload = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><script>alert(1)</script></svg>',
    );
    await expect(validateAndNormalizeImage(svgPayload)).rejects.toThrow(
      UnsupportedMediaTypeException,
    );

    const spoofedPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0x02, 0x03, 0x04,
    ]);
    await expect(validateAndNormalizeImage(spoofedPng)).rejects.toThrow(
      UnsupportedMediaTypeException,
    );

    const tinyPng = await sharp({
      create: { width: 8, height: 8, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .png()
      .toBuffer();
    await expect(validateAndNormalizeImage(tinyPng)).rejects.toThrow(BadRequestException);

    const oversized = Buffer.alloc(MAX_UPLOAD_BYTES + 10, 0xff);
    await expect(validateAndNormalizeImage(oversized)).rejects.toThrow(PayloadTooLargeException);
  });
});
