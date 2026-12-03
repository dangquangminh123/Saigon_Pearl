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
import { STORAGE_ADAPTER, type ObjectStorageAdapter } from '../src/media/storage.adapter';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * In-memory relational double enforcing the exact PostgreSQL UNIQUE & FK RESTRICT invariants
 * from prisma/migrations/20261203000000_init/migration.sql so full HTTP E2E runs deterministically
 * in CI and local shells without requiring external credentials.
 */
class InMemoryPrismaDouble {
  admins = new Map<
    string,
    { id: string; email: string; passwordHash: string; isActive: boolean; createdAt: Date; updatedAt: Date }
  >();
  sessions = new Map<
    string,
    {
      id: string;
      adminId: string;
      tokenHash: string;
      csrfTokenHash: string;
      expiresAt: Date;
      revokedAt: Date | null;
      createdAt: Date;
    }
  >();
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
  };

  adminSession = {
    create: async ({
      data,
    }: {
      data: { adminId: string; tokenHash: string; csrfTokenHash: string; expiresAt: Date };
    }) => {
      const row = {
        id: randomUUID(),
        adminId: data.adminId,
        tokenHash: data.tokenHash,
        csrfTokenHash: data.csrfTokenHash,
        expiresAt: data.expiresAt,
        revokedAt: null,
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
    updateMany: async ({
      where,
      data,
    }: {
      where: { id: string; revokedAt: null };
      data: { revokedAt: Date };
    }) => {
      const s = this.sessions.get(where.id);
      if (s && s.revokedAt === null) {
        s.revokedAt = data.revokedAt;
        return { count: 1 };
      }
      return { count: 0 };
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

describe('Saigon Purrs Backend API (e2e)', () => {
  let app: INestApplication;
  let db: InMemoryPrismaDouble;
  let storage: InMemoryStorageDouble;
  const origin = 'http://localhost:3000';
  const adminEmail = 'admin@saigonpurrs.org';
  const adminPassword = 'StrongAdminPassword!2026';

  const testEnv: AppEnvConfig = {
    nodeEnv: 'test',
    port: 4000,
    frontendOrigin: origin,
    databaseUrl: 'postgresql://localhost:5432/test',
    supabaseUrl: 'https://example-project.supabase.co',
    supabaseServiceRoleKey: 'test-service-role',
    storageBucket: 'site-media-test',
    sessionTtlHours: 24,
    sessionCookieName: 'sp_session_dev',
    isProduction: false,
  };

  beforeAll(async () => {
    db = new InMemoryPrismaDouble();
    storage = new InMemoryStorageDouble();

    const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
    const adminId = randomUUID();
    db.admins.set(adminId, {
      id: adminId,
      email: adminEmail,
      passwordHash,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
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

  it('blocks unauthenticated access to /admin/* and /auth/me with 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/news').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/media').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/content/home').expect(401);
  });

  it('enforces Origin check on login, sets HttpOnly cookie, enforces CSRF on mutations, and handles News + Media + Content lifecycle', async () => {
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
      .send({ email: adminEmail, password: 'WrongPassword123!' })
      .expect(401);

    // 3. Valid login sets HttpOnly cookie and returns csrfToken (no raw session token in body)
    const loginRes = await request(server)
      .post('/api/v1/auth/login')
      .set('Origin', origin)
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);

    expect(loginRes.body.ok).toBe(true);
    expect(loginRes.body.admin.email).toBe(adminEmail);
    expect(typeof loginRes.body.csrfToken).toBe('string');
    expect(loginRes.body.rawSessionToken).toBeUndefined();
    expect(loginRes.headers['cache-control']).toContain('no-store');

    const rawSetCookie = loginRes.headers['set-cookie'];
    const setCookies = Array.isArray(rawSetCookie) ? rawSetCookie : [String(rawSetCookie)];
    expect(setCookies[0]).toContain('sp_session_dev=');
    expect(setCookies[0]).toContain('HttpOnly');
    const cookieHeader = setCookies[0].split(';')[0];
    const csrfToken: string = loginRes.body.csrfToken;

    // 4. GET /auth/me restores session and identical csrfToken
    const meRes = await request(server)
      .get('/api/v1/auth/me')
      .set('Cookie', cookieHeader)
      .expect(200);
    expect(meRes.body.csrfToken).toBe(csrfToken);

    // 5. Mutation without x-csrf-token must fail with 403
    await request(server)
      .post('/api/v1/admin/news')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .send({
        title: 'Chuyện bé Mochi',
        facebookUrl: 'https://www.facebook.com/saigonpurrs/posts/101',
      })
      .expect(403);

    // 6. Rejects non-whitelisted DTO fields (forbidNonWhitelisted)
    await request(server)
      .post('/api/v1/admin/news')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .send({
        title: 'Chuyện bé Mochi',
        facebookUrl: 'https://www.facebook.com/saigonpurrs/posts/101',
        extraField: 'hack',
      })
      .expect(400);

    // 7. Create Facebook post (201) & verify duplicate mobile URL returns 409
    const createNewsRes = await request(server)
      .post('/api/v1/admin/news')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .send({
        title: '  Hành trình chăm sóc bé Mochi tuần đầu tiên  ',
        facebookUrl: 'https://m.facebook.com/saigonpurrs/posts/101?fbclid=tracking123',
      })
      .expect(201);

    expect(createNewsRes.body.item.title).toBe('Hành trình chăm sóc bé Mochi tuần đầu tiên');
    expect(createNewsRes.body.item.facebookUrl).toBe(
      'https://www.facebook.com/saigonpurrs/posts/101',
    );
    const postId: string = createNewsRes.body.item.id;

    await request(server)
      .post('/api/v1/admin/news')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .send({
        title: 'Bản trùng',
        facebookUrl: 'https://www.facebook.com/saigonpurrs/posts/101/',
      })
      .expect(409);

    // Public /public/news reflects the created post immediately
    const pubNews = await request(server).get('/api/v1/public/news').expect(200);
    expect(pubNews.body.items).toHaveLength(1);
    expect(pubNews.body.items[0].id).toBe(postId);

    // 8. Upload valid PNG image -> converted to WebP in Storage
    const validPng = await sharp({
      create: { width: 400, height: 300, channels: 3, background: { r: 155, g: 120, b: 98 } },
    })
      .png()
      .toBuffer();

    const uploadRes = await request(server)
      .post('/api/v1/admin/media')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .field('altText', 'Ảnh banner mới')
      .attach('file', validPng, { filename: 'banner.png', contentType: 'image/png' })
      .expect(201);

    const mediaId: string = uploadRes.body.item.id;
    expect(uploadRes.body.item.mimeType).toBe('image/webp');
    expect(storage.objects.size).toBe(1);

    // 9. Attach uploaded image to Homepage hero.banner slot (version 0 -> 1)
    const patchContentRes = await request(server)
      .patch('/api/v1/admin/content/home/hero')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .send({
        version: 0,
        slots: { banner: mediaId },
      })
      .expect(200);

    expect(patchContentRes.body.section.version).toBe(1);
    expect(patchContentRes.body.section.slots[0].effectiveUrl).toContain('.webp');

    // Stale version (0 instead of 1) must fail with 409 VERSION_CONFLICT
    await request(server)
      .patch('/api/v1/admin/content/home/hero')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .send({
        version: 0,
        slots: { banner: null },
      })
      .expect(409);

    // Public /public/content/home serves the updated WebP URL
    const pubHome = await request(server).get('/api/v1/public/content/home').expect(200);
    expect(pubHome.body.sections.hero.slots.banner).toBe(uploadRes.body.item.url);

    // 10. Deleting an image currently in use on Homepage must be blocked with 409 MEDIA_IN_USE
    const delBlocked = await request(server)
      .delete(`/api/v1/admin/media/${mediaId}`)
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .expect(409);
    expect(delBlocked.body.error).toBe('MEDIA_IN_USE');

    // 11. Reset hero.banner back to default (version 1 -> 2), then delete media succeeds
    await request(server)
      .patch('/api/v1/admin/content/home/hero')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .send({
        version: 1,
        slots: { banner: null },
      })
      .expect(200);

    await request(server)
      .delete(`/api/v1/admin/media/${mediaId}`)
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .expect(200);
    expect(storage.objects.size).toBe(0);

    // 12. Logout revokes session so subsequent /auth/me returns 401
    await request(server)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookieHeader)
      .set('Origin', origin)
      .set('x-csrf-token', csrfToken)
      .expect(200);

    await request(server).get('/api/v1/auth/me').set('Cookie', cookieHeader).expect(401);
  });
});
