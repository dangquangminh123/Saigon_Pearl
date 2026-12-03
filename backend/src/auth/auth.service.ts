import { createHmac } from 'node:crypto';
import { Injectable, Inject, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import type { Response } from 'express';
import { generateRandomToken, sha256Hex } from '../common/security/crypto.util';
import { APP_ENV_CONFIG, type AppEnvConfig } from '../config/env.config';
import { PrismaService } from '../prisma/prisma.service';

export { APP_ENV_CONFIG };

// Precomputed Argon2id dummy hash so non-existent email lookups run identical CPU/memory cost
const DUMMY_ARGON2_HASH_PROMISE = argon2.hash('dummy-constant-time-pad-not-valid', {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
});

export interface AuthenticatedSessionContext {
  admin: {
    id: string;
    email: string;
  };
  sessionId: string;
  csrfToken: string;
  csrfTokenHash: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(APP_ENV_CONFIG) private readonly env: AppEnvConfig,
  ) {}

  deriveCsrfToken(rawSessionToken: string): string {
    return createHmac('sha256', 'saigon-purrs-csrf-v1')
      .update(rawSessionToken, 'utf8')
      .digest('base64url');
  }

  async hashPassword(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });
  }

  async login(
    emailRaw: string,
    password: string,
  ): Promise<{
    rawSessionToken: string;
    csrfToken: string;
    expiresAt: Date;
    admin: { id: string; email: string };
  }> {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.prisma.adminUser.findUnique({ where: { email } });

    const candidateHash = user?.passwordHash ?? (await DUMMY_ARGON2_HASH_PROMISE);
    let passwordValid = false;
    try {
      passwordValid = await argon2.verify(candidateHash, password);
    } catch {
      passwordValid = false;
    }

    if (!user || !user.isActive || !passwordValid) {
      throw new UnauthorizedException({
        error: 'INVALID_CREDENTIALS',
        message: 'Email hoặc mật khẩu không chính xác.',
      });
    }

    const rawSessionToken = generateRandomToken(32);
    const tokenHash = sha256Hex(rawSessionToken);
    const csrfToken = this.deriveCsrfToken(rawSessionToken);
    const csrfTokenHash = sha256Hex(csrfToken);
    const expiresAt = new Date(Date.now() + this.env.sessionTtlHours * 3600 * 1000);

    await this.prisma.adminSession.create({
      data: {
        adminId: user.id,
        tokenHash,
        csrfTokenHash,
        expiresAt,
      },
    });

    return {
      rawSessionToken,
      csrfToken,
      expiresAt,
      admin: { id: user.id, email: user.email },
    };
  }

  async validateSessionToken(
    rawSessionToken: string | undefined,
  ): Promise<AuthenticatedSessionContext> {
    if (!rawSessionToken || rawSessionToken.length < 24 || rawSessionToken.length > 128) {
      throw new UnauthorizedException({
        error: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
      });
    }

    const tokenHash = sha256Hex(rawSessionToken);
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { admin: true },
    });

    const now = new Date();
    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= now ||
      !session.admin.isActive
    ) {
      throw new UnauthorizedException({
        error: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      });
    }

    const csrfToken = this.deriveCsrfToken(rawSessionToken);
    return {
      admin: {
        id: session.admin.id,
        email: session.admin.email,
      },
      sessionId: session.id,
      csrfToken,
      csrfTokenHash: session.csrfTokenHash,
    };
  }

  async revokeSessionById(sessionId: string): Promise<void> {
    await this.prisma.adminSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  setSessionCookie(res: Response, rawSessionToken: string, expiresAt: Date): void {
    res.cookie(this.env.sessionCookieName, rawSessionToken, {
      httpOnly: true,
      secure: this.env.isProduction,
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });
  }

  clearSessionCookie(res: Response): void {
    res.clearCookie(this.env.sessionCookieName, {
      httpOnly: true,
      secure: this.env.isProduction,
      sameSite: 'lax',
      path: '/',
    });
  }
}
