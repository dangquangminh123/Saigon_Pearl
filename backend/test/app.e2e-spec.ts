import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import sharp from 'sharp';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { APP_ENV_CONFIG } from '../src/auth/auth.service';
import { configureNestApp } from '../src/bootstrap-app';
import type { AppEnvConfig } from '../src/config/env.config';
import {
  LocalDevDiskStorageAdapter,
  STORAGE_ADAPTER,
  type ObjectStorageAdapter,
} from '../src/media/storage.adapter';
import { PrismaService } from '../src/prisma/prisma.service';

interface AdminUserRow {
  id: string;
  email: string;
  passwordHash: string;
  isActive: boolean;
  failedLoginCount: number;
  lockedUntil: Date | null;
  passwordChangedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface AdminSessionRow {
  id: string;
  adminId: string;
  tokenHash: string;
  accessExpiresAt: Date;
  refreshTokenHash: string;
  prevRefreshTokenHash: string | null;
  csrfTokenHash: string;
  userAgentHash: string | null;
  deviceLabel: string;
  lastUsedAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  revokeReason: string | null;
  createdAt: Date;
}

class InMemoryPrismaDouble {
  admins = new Map<string, AdminUserRow>();
  sessions = new Map<string, AdminSessionRow>();
  posts = new Map<
    string,
    {
      id: string;
      title: string;
      facebookUrl: string;
      normalizedUrl: string;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  media = new Map<
    string,
    {
      id: string;
      bucket: string;
      objectKey: string;
      mimeType: string;
      sizeBytes: number;
      width: number;
      height: number;
      altText: string | null;
      state: 'PENDING' | 'READY' | 'FAILED' | 'DELETING';
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  sections = new Map<
    string,
    {
      id: string;
      pageKey: string;
      sectionKey: string;
      contentVi: Record<string, unknown>;
      contentEn: Record<string, unknown>;
      version: number;
      updatedAt: Date;
    }
  >();
  sectionMediaStore = new Map<
    string,
    { id: string; sectionId: string; slotKey: string; mediaId: string; createdAt: Date }
  >();

  async checkReady(): Promise<boolean> {
    return true;
  }

  async $disconnect(): Promise<void> {}

  async $transaction<T>(fn: (tx: InMemoryPrismaDouble) => Promise<T>): Promise<T> {
    return fn(this);
  }

  adminUser = {
    findUnique: async ({ where }: { where: { email?: string; id?: string } }) => {
      for (const u of this.admins.values()) {
        if ((where.email && u.email === where.email) || (where.id && u.id === where.id)) {
          return u;
        }
      }
      return null;
    },
    update: async ({
      where,
      data,
    }: {
      where: { id: string };
      data: Partial<AdminUserRow>;
    }) => {
      const target = this.admins.get(where.id);
      if (!target) throw new Error('User not found');
      const updated: AdminUserRow = {
        ...target,
        ...data,
        updatedAt: new Date(),
      };
      this.admins.set(where.id, updated);
      return updated;
    },
  };

  adminSession = {
    create: async ({
      data,
    }: {
      data: Omit<AdminSessionRow, 'id' | 'revokedAt' | 'revokeReason' | 'createdAt'>;
    }) => {
      const row: AdminSessionRow = {
        id: randomUUID(),
        ...data,
        revokedAt: null,
        revokeReason: null,
        createdAt: new Date(),
      };
      this.sessions.set(row.id, row);
      return row;
    },
    findUnique: async ({ where }: { where: { tokenHash: string } }) => {
      for (const s of this.sessions.values()) {
        if (s.tokenHash === where.tokenHash) {
          const admin = this.admins.get(s.adminId);
          if (!admin) return null;
          return { ...s, admin };
        }
      }
      return null;
    },
    findFirst: async ({
      where,
    }: {
      where: {
        OR: Array<{ refreshTokenHash?: string; prevRefreshTokenHash?: string }>;
      };
    }) => {
      for (const s of this.sessions.values()) {
        const matched = where.OR.some(
          (cond) =>
            (cond.refreshTokenHash && s.refreshTokenHash === cond.refreshTokenHash) ||
            (cond.prevRefreshTokenHash && s.prevRefreshTokenHash === cond.prevRefreshTokenHash),
        );
        if (matched) {
          const admin = this.admins.get(s.adminId);
          if (!admin) return null;
          return { ...s, admin };
        }
      }
      return null;
    },
    findMany: async ({
      where,
    }: {
      where: { adminId: string; revokedAt: null; expiresAt: { gt: Date } };
    }) => {
      return Array.from(this.sessions.values())
        .filter(
          (s) =>
            s.adminId === where.adminId &&
            s.revokedAt === null &&
            s.expiresAt > where.expiresAt.gt,
        )
        .sort((a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime());
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: {
        id?: string | { not: string };
        adminId?: string;
        refreshTokenHash?: string;
        revokedAt?: null;
      };
      data: Partial<AdminSessionRow>;
    }) => {
      let count = 0;
      for (const s of this.sessions.values()) {
        if (where.adminId && s.adminId !== where.adminId) continue;
        if (typeof where.id === 'string' && s.id !== where.id) continue;
        if (typeof where.id === 'object' && where.id.not && s.id === where.id.not) continue;
        if (where.refreshTokenHash && s.refreshTokenHash !== where.refreshTokenHash) continue;
        if (where.revokedAt === null && s.revokedAt !== null) continue;

        Object.assign(s, data);
        count += 1;
      }
      return { count };
    },
  };

  facebookPost = {
    findMany: async () => {
      return Array.from(this.posts.values()).sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
      );
    },
    findUnique: async ({ where }: { where: { id: string } }) => {
      return this.posts.get(where.id) ?? null;
    },
    create: async ({
      data,
    }: {
      data: { title: string; facebookUrl: string; normalizedUrl: string };
    }) => {
      for (const existing of this.posts.values()) {
        if (existing.normalizedUrl === data.normalizedUrl) {
          const err = new Error('Unique constraint failed') as Error & { code: string };
          err.code = 'P2002';
          throw err;
        }
      }
      const now = new Date();
      const row = {
        id: randomUUID(),
        title: data.title,
        facebookUrl: data.facebookUrl,
        normalizedUrl: data.normalizedUrl,
        createdAt: now,
        updatedAt: now,
      };
      this.posts.set(row.id, row);
      return row;
    },
    update: async ({
      where,
      data,
    }: {
      where: { id: string };
      data: { title?: string; facebookUrl?: string; normalizedUrl?: string };
    }) => {
      const target = this.posts.get(where.id);
      if (!target) throw new Error('Not found');
      if (data.normalizedUrl) {
        for (const existing of this.posts.values()) {
          if (existing.id !== where.id && existing.normalizedUrl === data.normalizedUrl) {
            const err = new Error('Unique constraint failed') as Error & { code: string };
            err.code = 'P2002';
            throw err;
          }
        }
      }
      const updated = {
        ...target,
        ...data,
        updatedAt: new Date(),
      };
      this.posts.set(where.id, updated);
      return updated;
    },
    delete: async ({ where }: { where: { id: string } }) => {
      const row = this.posts.get(where.id);
      this.posts.delete(where.id);
      return row;
    },
  };

  mediaAsset = {
    findMany: async ({
      where,
    }: {
      where?: { state?: string; id?: { in: string[] } };
    }) => {
      const list = Array.from(this.media.values()).filter((m) => {
        if (where?.state && m.state !== where.state) return false;
        if (where?.id?.in && !where.id.in.includes(m.id)) return false;
        return true;
      });
      return list
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map((m) => ({
          ...m,
          _count: {
            sectionLinks: Array.from(this.sectionMediaStore.values()).filter((l) => l.mediaId === m.id)
              .length,
          },
        }));
    },
    findUnique: async ({ where }: { where: { id: string } }) => {
      const m = this.media.get(where.id);
      if (!m) return null;
      return {
        ...m,
        _count: {
          sectionLinks: Array.from(this.sectionMediaStore.values()).filter((l) => l.mediaId === m.id)
            .length,
        },
      };
    },
    create: async ({
      data,
    }: {
      data: {
        id: string;
        bucket: string;
        objectKey: string;
        mimeType: string;
        sizeBytes: number;
        width: number;
        height: number;
        altText: string | null;
        state: 'PENDING' | 'READY' | 'FAILED' | 'DELETING';
      };
    }) => {
      const now = new Date();
      const row = { ...data, createdAt: now, updatedAt: now };
      this.media.set(row.id, row);
      return row;
    },
    update: async ({
      where,
      data,
    }: {
      where: { id: string };
      data: { state: 'PENDING' | 'READY' | 'FAILED' | 'DELETING' };
    }) => {
      const cur = this.media.get(where.id)!;
      const updated = { ...cur, ...data, updatedAt: new Date() };
      this.media.set(where.id, updated);
      return updated;
    },
    delete: async ({ where }: { where: { id: string } }) => {
      const linked = Array.from(this.sectionMediaStore.values()).some((l) => l.mediaId === where.id);
      if (linked) {
        const err = new Error('FK Restrict') as Error & { code: string };
        err.code = 'P2003';
        throw err;
      }
      const cur = this.media.get(where.id);
      this.media.delete(where.id);
      return cur;
    },
  };

  siteSection = {
    findMany: async ({ where }: { where: { pageKey: string } }) => {
      return Array.from(this.sections.values())
        .filter((s) => s.pageKey === where.pageKey)
        .map((s) => ({
          ...s,
          mediaSlots: Array.from(this.sectionMediaStore.values())
            .filter((l) => l.sectionId === s.id)
            .map((l) => ({
              ...l,
              media: this.media.get(l.mediaId)!,
            })),
        }));
    },
    findUnique: async ({
      where,
    }: {
      where: { pageKey_sectionKey: { pageKey: string; sectionKey: string } };
    }) => {
      for (const s of this.sections.values()) {
        if (
          s.pageKey === where.pageKey_sectionKey.pageKey &&
          s.sectionKey === where.pageKey_sectionKey.sectionKey
        ) {
          return {
            ...s,
            mediaSlots: Array.from(this.sectionMediaStore.values()).filter((l) => l.sectionId === s.id),
          };
        }
      }
      return null;
    },
    create: async ({
      data,
    }: {
      data: {
        pageKey: string;
        sectionKey: string;
        contentVi: Record<string, unknown>;
        contentEn: Record<string, unknown>;
        version: number;
      };
    }) => {
      for (const s of this.sections.values()) {
        if (s.pageKey === data.pageKey && s.sectionKey === data.sectionKey) {
          const err = new Error('Unique') as Error & { code: string };
          err.code = 'P2002';
          throw err;
        }
      }
      const row = {
        id: randomUUID(),
        ...data,
        updatedAt: new Date(),
      };
      this.sections.set(row.id, row);
      return row;
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: { id: string; version: number };
      data: { version: { increment: number }; updatedAt: Date };
    }) => {
      const cur = this.sections.get(where.id);
      if (!cur || cur.version !== where.version) {
        return { count: 0 };
      }
      cur.version += data.version.increment;
      cur.updatedAt = data.updatedAt;
      return { count: 1 };
    },
  };

  sectionMedia = {
    deleteMany: async ({ where }: { where: { sectionId: string; slotKey: string } }) => {
      let count = 0;
      for (const [id, link] of this.sectionMediaStore.entries()) {
        if (link.sectionId === where.sectionId && link.slotKey === where.slotKey) {
          this.sectionMediaStore.delete(id);
          count += 1;
        }
      }
      return { count };
    },
    upsert: async ({
      where,
      create,
      update,
    }: {
      where: { sectionId_slotKey: { sectionId: string; slotKey: string } };
      create: { sectionId: string; slotKey: string; mediaId: string };
      update: { mediaId: string };
    }) => {
      for (const link of this.sectionMediaStore.values()) {
        if (
          link.sectionId === where.sectionId_slotKey.sectionId &&
          link.slotKey === where.sectionId_slotKey.slotKey
        ) {
          link.mediaId = update.mediaId;
          return link;
        }
      }
      const row = { id: randomUUID(), ...create, createdAt: new Date() };
      this.sectionMediaStore.set(row.id, row);
      return row;
    },
  };
}

class InMemoryStorageDouble implements ObjectStorageAdapter {
  readonly bucket = 'site-media-test';
  objects = new Map<string, Buffer>();

  async uploadObject(params: { objectKey: string; buffer: Buffer }): Promise<void> {
    this.objects.set(params.objectKey, params.buffer);
  }

  async deleteObject(objectKey: string): Promise<void> {
    this.objects.delete(objectKey);
  }

  getPublicUrl(bucket: string, objectKey: string): string {
    return `https://example-project.supabase.co/storage/v1/object/public/${bucket}/${objectKey}`;
  }
}

function extractCookieValue(setCookieHeaders: string[], name: string): string {
  const found = setCookieHeaders.find((c) => c.startsWith(`${name}=`));
  if (!found) {
    throw new Error(`Missing Set-Cookie for ${name}`);
  }
  return found.split(';')[0];
}

describe('Saigon Purrs Backend API (e2e)', () => {
  let app: INestApplication;
  let db: InMemoryPrismaDouble;
  let storage: InMemoryStorageDouble;
  const origin = 'http://localhost:3000';
  const adminEmail = 'admin@gmail.com';
  const adminPassword = '123456789';
  const chromeUa =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';

  const testEnv: AppEnvConfig = {
    nodeEnv: 'test',
    port: 4000,
    frontendOrigin: origin,
    databaseUrl: 'postgresql://localhost:5432/test',
    supabaseUrl: 'https://example-project.supabase.co',
    supabaseServiceRoleKey: 'test-service-role',
    storageBucket: 'site-media-test',
    accessTokenTtlMinutes: 15,
    sessionTtlHours: 168,
    sessionCookieName: 'sp_session_dev',
    refreshCookieName: 'sp_refresh_dev',
    isProduction: false,
  };

  beforeAll(async () => {
    db = new InMemoryPrismaDouble();
    storage = new InMemoryStorageDouble();

    const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
    const adminId = randomUUID();
    const now = new Date();
    db.admins.set(adminId, {
      id: adminId,
      email: adminEmail,
      passwordHash,
      isActive: true,
      failedLoginCount: 0,
      lockedUntil: null,
      passwordChangedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(db)
      .overrideProvider(STORAGE_ADAPTER)
      .useValue(storage)
      .overrideProvider(APP_ENV_CONFIG)
      .useValue(testEnv)
      .compile();

    app = moduleFixture.createNestApplication();
    configureNestApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves /api/v1/health and /api/v1/ready publicly', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect({ ok: true, status: 'up' });

    await request(app.getHttpServer())
      .get('/api/v1/ready')
      .expect(200)
      .expect({ ok: true, status: 'ready' });
  });

  it('blocks unauthenticated access to /admin/* and /auth/* protected endpoints with 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    await request(app.getHttpServer()).get('/api/v1/auth/sessions').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/news').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/media').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/content/home').expect(401);
  });

  it('enforces Origin + CSRF, handles News + Media + Content lifecycle, and verifies Refresh Token rotation + Theft Detection + Anti-Sabotage Password Change', async () => {
    const server = app.getHttpServer();

    // 1. Login with forged Origin must fail with 403
    await request(server)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example')
      .send({ email: adminEmail, password: adminPassword })
      .expect(403);

    // 2. Login with wrong password must fail with 401
    await request(server)
      .post('/api/v1/auth/login')
      .set('Origin', origin)
      .set('User-Agent', chromeUa)
      .send({ email: adminEmail, password: 'WrongPassword123!' })
      .expect(401);

    // 3. Valid login sets BOTH HttpOnly Access & Refresh cookies, zero raw tokens in JSON body
    const loginRes = await request(server)
      .post('/api/v1/auth/login')
      .set('Origin', origin)
      .set('User-Agent', chromeUa)
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);

    expect(loginRes.body.ok).toBe(true);
    expect(loginRes.body.admin.email).toBe(adminEmail);
    expect(typeof loginRes.body.csrfToken).toBe('string');
    expect(loginRes.body.rawAccessToken).toBeUndefined();
    expect(loginRes.body.rawRefreshToken).toBeUndefined();

    const rawSetCookie = loginRes.headers['set-cookie'];
    const setCookies = Array.isArray(rawSetCookie) ? rawSetCookie : [String(rawSetCookie)];
    expect(setCookies.every((c) => c.includes('HttpOnly'))).toBe(true);

    const accessCookie1 = extractCookieValue(setCookies, 'sp_session_dev');
    const refreshCookie1 = extractCookieValue(setCookies, 'sp_refresh_dev');
    const csrfToken1: string = loginRes.body.csrfToken;

    // 4. Stolen cookie used from a different User-Agent (e.g., curl) must fail with 401 SESSION_FINGERPRINT_MISMATCH
    const hijackRes = await request(server)
      .get('/api/v1/auth/me')
      .set('Cookie', accessCookie1)
      .set('User-Agent', 'curl/8.4.0')
      .expect(401);
    expect(hijackRes.body.error).toBe('SESSION_FINGERPRINT_MISMATCH');

    // 5. Same User-Agent restores session and lists active session device label
    const meRes = await request(server)
      .get('/api/v1/auth/me')
      .set('Cookie', accessCookie1)
      .set('User-Agent', chromeUa)
      .expect(200);
    expect(meRes.body.csrfToken).toBe(csrfToken1);

    const sessionsRes = await request(server)
      .get('/api/v1/auth/sessions')
      .set('Cookie', accessCookie1)
      .set('User-Agent', chromeUa)
      .expect(200);
    expect(sessionsRes.body.items).toHaveLength(1);
    expect(sessionsRes.body.items[0].deviceLabel).toBe('Chrome · macOS');
    expect(sessionsRes.body.items[0].isCurrent).toBe(true);

    // 6. Refresh Token Rotation: issues new Access Token + new Refresh Token + new CSRF Token
    const refreshRes = await request(server)
      .post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('User-Agent', chromeUa)
      .set('Cookie', refreshCookie1)
      .expect(200);

    const refreshSetCookies = Array.isArray(refreshRes.headers['set-cookie'])
      ? refreshRes.headers['set-cookie']
      : [String(refreshRes.headers['set-cookie'])];
    const accessCookie2 = extractCookieValue(refreshSetCookies, 'sp_session_dev');
    const refreshCookie2 = extractCookieValue(refreshSetCookies, 'sp_refresh_dev');
    const csrfToken2: string = refreshRes.body.csrfToken;

    expect(accessCookie2).not.toBe(accessCookie1);
    expect(refreshCookie2).not.toBe(refreshCookie1);
    expect(csrfToken2).not.toBe(csrfToken1);

    // 7. News + Media + Content CRUD using the rotated Access Token & CSRF Token
    const createNewsRes = await request(server)
      .post('/api/v1/admin/news')
      .set('Cookie', accessCookie2)
      .set('User-Agent', chromeUa)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken2)
      .send({
        title: '  Hành trình chăm sóc bé Mochi tuần đầu tiên  ',
        facebookUrl: 'https://m.facebook.com/saigonpurrs/posts/101?fbclid=tracking123',
      })
      .expect(201);

    expect(createNewsRes.body.item.facebookUrl).toBe(
      'https://www.facebook.com/saigonpurrs/posts/101',
    );

    const validPng = await sharp({
      create: { width: 400, height: 300, channels: 3, background: { r: 140, g: 104, b: 82 } },
    })
      .png()
      .toBuffer();

    const uploadRes = await request(server)
      .post('/api/v1/admin/media')
      .set('Cookie', accessCookie2)
      .set('User-Agent', chromeUa)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken2)
      .field('altText', 'Ảnh banner mới')
      .attach('file', validPng, { filename: 'banner.png', contentType: 'image/png' })
      .expect(201);

    const mediaId: string = uploadRes.body.item.id;
    expect(uploadRes.body.item.mimeType).toBe('image/webp');

    await request(server)
      .patch('/api/v1/admin/content/home/hero')
      .set('Cookie', accessCookie2)
      .set('User-Agent', chromeUa)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken2)
      .send({
        version: 0,
        slots: { banner: mediaId },
      })
      .expect(200);

    // Deleting in-use media is blocked with 409 MEDIA_IN_USE
    await request(server)
      .delete(`/api/v1/admin/media/${mediaId}`)
      .set('Cookie', accessCookie2)
      .set('User-Agent', chromeUa)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken2)
      .expect(409);

    // Reset slot and delete media
    await request(server)
      .patch('/api/v1/admin/content/home/hero')
      .set('Cookie', accessCookie2)
      .set('User-Agent', chromeUa)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken2)
      .send({
        version: 1,
        slots: { banner: null },
      })
      .expect(200);

    await request(server)
      .delete(`/api/v1/admin/media/${mediaId}`)
      .set('Cookie', accessCookie2)
      .set('User-Agent', chromeUa)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken2)
      .expect(200);

    // 8. Refresh Token Theft / Reuse Detection: replaying old refreshCookie1 kills the entire session immediately!
    const reuseRes = await request(server)
      .post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('User-Agent', chromeUa)
      .set('Cookie', refreshCookie1)
      .expect(401);
    expect(reuseRes.body.error).toBe('TOKEN_REUSE_DETECTED');

    // Even the latest rotated accessCookie2 is now revoked!
    await request(server)
      .get('/api/v1/auth/me')
      .set('Cookie', accessCookie2)
      .set('User-Agent', chromeUa)
      .expect(401);

    // 9. Anti-Sabotage: Login on 2 devices -> Change password on Device A -> Device B is revoked immediately!
    const devARes = await request(server)
      .post('/api/v1/auth/login')
      .set('Origin', origin)
      .set('User-Agent', chromeUa)
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);
    const devACookies = Array.isArray(devARes.headers['set-cookie'])
      ? devARes.headers['set-cookie']
      : [String(devARes.headers['set-cookie'])];
    const devAAccess = extractCookieValue(devACookies, 'sp_session_dev');
    const devACsrf: string = devARes.body.csrfToken;

    const firefoxUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0';
    const devBRes = await request(server)
      .post('/api/v1/auth/login')
      .set('Origin', origin)
      .set('User-Agent', firefoxUa)
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);
    const devBCookies = Array.isArray(devBRes.headers['set-cookie'])
      ? devBRes.headers['set-cookie']
      : [String(devBRes.headers['set-cookie'])];
    const devBAccess = extractCookieValue(devBCookies, 'sp_session_dev');

    const pwChangeRes = await request(server)
      .post('/api/v1/auth/change-password')
      .set('Origin', origin)
      .set('User-Agent', chromeUa)
      .set('Cookie', devAAccess)
      .set('x-csrf-token', devACsrf)
      .send({
        currentPassword: adminPassword,
        newPassword: 'NewSafePassword2026!',
      })
      .expect(200);
    expect(pwChangeRes.body.revokedOtherSessions).toBe(1);

    // Device B (attacker holding old session) is immediately kicked out (401)!
    await request(server)
      .get('/api/v1/auth/me')
      .set('Cookie', devBAccess)
      .set('User-Agent', firefoxUa)
      .expect(401);

    // Device A stays authenticated!
    await request(server)
      .get('/api/v1/auth/me')
      .set('Cookie', devAAccess)
      .set('User-Agent', chromeUa)
      .expect(200);
  });

  it('verifies LocalDevDiskStorageAdapter writes WebP safely and blocks path traversal', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sp-local-media-test-'));
    try {
      const adapter = new LocalDevDiskStorageAdapter('site-media', tmpDir);
      const key = `images/2026/12/${randomUUID()}.webp`;
      await adapter.uploadObject({
        objectKey: key,
        buffer: Buffer.from('RIFF-test-webp'),
        contentType: 'image/webp',
      });

      expect(adapter.getPublicUrl('site-media', key)).toBe(`/backend/public/local-media/${key}`);

      await expect(
        adapter.uploadObject({
          objectKey: '../../etc/passwd',
          buffer: Buffer.from('bad'),
          contentType: 'image/webp',
        }),
      ).rejects.toThrow();

      await adapter.deleteObject(key);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
