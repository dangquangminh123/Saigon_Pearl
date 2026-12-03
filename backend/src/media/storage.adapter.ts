import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { APP_ENV_CONFIG, type AppEnvConfig } from '../config/env.config';

export const STORAGE_ADAPTER = 'STORAGE_ADAPTER';

export interface ObjectStorageAdapter {
  readonly bucket: string;
  uploadObject(params: {
    objectKey: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<void>;
  deleteObject(objectKey: string): Promise<void>;
  getPublicUrl(bucket: string, objectKey: string): string;
}

@Injectable()
export class SupabaseStorageAdapter implements ObjectStorageAdapter {
  readonly bucket: string;
  private client: SupabaseClient | null = null;

  constructor(@Inject(APP_ENV_CONFIG) private readonly env: AppEnvConfig) {
    this.bucket = env.storageBucket;
    if (env.supabaseUrl && env.supabaseServiceRoleKey) {
      this.client = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
    }
  }

  private ensureClient(): SupabaseClient {
    if (!this.client || !this.env.supabaseUrl) {
      throw new ServiceUnavailableException({
        error: 'STORAGE_NOT_CONFIGURED',
        message: 'Kho lưu trữ ảnh Supabase chưa được cấu hình trên máy chủ.',
      });
    }
    return this.client;
  }

  async uploadObject(params: {
    objectKey: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<void> {
    const client = this.ensureClient();
    const { error } = await client.storage
      .from(this.bucket)
      .upload(params.objectKey, params.buffer, {
        contentType: params.contentType,
        upsert: false,
        cacheControl: '31536000',
      });
    if (error) {
      throw new ServiceUnavailableException({
        error: 'STORAGE_UPLOAD_FAILED',
        message: 'Không thể tải ảnh lên kho lưu trữ. Vui lòng thử lại.',
      });
    }
  }

  async deleteObject(objectKey: string): Promise<void> {
    const client = this.ensureClient();
    const { error } = await client.storage.from(this.bucket).remove([objectKey]);
    if (error) {
      throw new ServiceUnavailableException({
        error: 'STORAGE_DELETE_FAILED',
        message: 'Không thể xóa tệp khỏi kho lưu trữ đám mây.',
      });
    }
  }

  getPublicUrl(bucket: string, objectKey: string): string {
    const base = this.env.supabaseUrl || 'https://unconfigured-storage.invalid';
    const safeKey = objectKey
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    return `${base}/storage/v1/object/public/${encodeURIComponent(bucket)}/${safeKey}`;
  }
}

/**
 * Local development fallback adapter used ONLY when NODE_ENV !== 'production' and
 * SUPABASE_URL is not configured yet, so admins/developers can upload and preview
 * WebP images locally out-of-the-box without cloud credentials.
 */
export class LocalDevDiskStorageAdapter implements ObjectStorageAdapter {
  readonly bucket: string;
  readonly rootDir: string;

  constructor(bucket: string, customRootDir?: string) {
    this.bucket = bucket;
    this.rootDir = path.resolve(customRootDir || path.join(process.cwd(), '.local-storage'));
  }

  private resolveSafeFilePath(objectKey: string): string {
    const normalized = objectKey.replace(/^\/+/, '');
    if (!/^images\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.webp$/i.test(normalized)) {
      throw new ServiceUnavailableException({
        error: 'INVALID_STORAGE_KEY',
        message: 'Đường dẫn tệp lưu trữ không hợp lệ.',
      });
    }
    const targetPath = path.resolve(this.rootDir, normalized);
    if (!targetPath.startsWith(this.rootDir + path.sep)) {
      throw new ServiceUnavailableException({
        error: 'INVALID_STORAGE_KEY',
        message: 'Đường dẫn tệp lưu trữ không hợp lệ.',
      });
    }
    return targetPath;
  }

  async uploadObject(params: {
    objectKey: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<void> {
    const targetPath = this.resolveSafeFilePath(params.objectKey);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, params.buffer);
  }

  async deleteObject(objectKey: string): Promise<void> {
    const targetPath = this.resolveSafeFilePath(objectKey);
    await fs.unlink(targetPath).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') {
        throw err;
      }
    });
  }

  getPublicUrl(_bucket: string, objectKey: string): string {
    const safeKey = objectKey
      .replace(/^\/+/, '')
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    return `/backend/public/local-media/${safeKey}`;
  }
}
