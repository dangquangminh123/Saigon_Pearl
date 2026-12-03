import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AppEnvConfig } from '../config/env.config';
import { APP_ENV_CONFIG } from '../auth/auth.service';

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
    const { error } = await client.storage.from(this.bucket).upload(params.objectKey, params.buffer, {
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
