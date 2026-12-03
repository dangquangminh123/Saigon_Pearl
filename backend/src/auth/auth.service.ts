import { createHmac } from 'node:crypto';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import type { Response } from 'express';
import {
  generateRandomToken,
  sha256Hex,
  timingSafeEqualHex,
} from '../common/security/crypto.util';
import { APP_ENV_CONFIG, type AppEnvConfig } from '../config/env.config';
import { PrismaService } from '../prisma/prisma.service';

export { APP_ENV_CONFIG };

// Precomputed Argon2id dummy hash so non-existent or locked email lookups run identical CPU/memory cost
const DUMMY_ARGON2_HASH_PROMISE = argon2.hash('dummy-constant-time-pad-not-valid', {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
});

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const ACCOUNT_LOCKOUT_MS = 5 * 60 * 1000;

export interface AuthenticatedSessionContext {
  admin: {
    id: string;
    email: string;
  };
  sessionId: string;
  csrfToken: string;
  csrfTokenHash: string;
}

export interface IssuedAuthTokens {
  rawAccessToken: string;
  rawRefreshToken: string;
  csrfToken: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
  admin: { id: string; email: string };
}

export interface ActiveSessionInfoDto {
  id: string;
  deviceLabel: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export function normalizeUserAgent(uaHeader: string | undefined): {
  userAgentHash: string;
  deviceLabel: string;
} {
  const trimmed = (uaHeader || '').trim().slice(0, 512);
  const normalized = trimmed.length > 0 ? trimmed : 'unknown-agent';
  const userAgentHash = sha256Hex(`sp-ua-v1:${normalized}`);

  if (!trimmed) {
    return { userAgentHash, deviceLabel: 'Thiết bị quản trị' };
  }

  const browser = /Edg\//i.test(trimmed)
    ? 'Edge'
    : /Chrome\//i.test(trimmed) && !/Chromium/i.test(trimmed)
      ? 'Chrome'
      : /Firefox\//i.test(trimmed)
        ? 'Firefox'
        : /Safari\//i.test(trimmed)
          ? 'Safari'
          : 'Trình duyệt';

  const os = /iPhone|iPad|iOS/i.test(trimmed)
    ? 'iOS'
    : /Android/i.test(trimmed)
      ? 'Android'
      : /Mac OS X|Macintosh/i.test(trimmed)
        ? 'macOS'
        : /Windows/i.test(trimmed)
          ? 'Windows'
          : /Linux/i.test(trimmed)
            ? 'Linux'
            : '';

  const deviceLabel = os ? `${browser} · ${os}` : browser;
  return { userAgentHash, deviceLabel };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(APP_ENV_CONFIG) private readonly env: AppEnvConfig,
  ) {}

  deriveCsrfToken(rawAccessToken: string): string {
    return createHmac('sha256', 'saigon-purrs-csrf-v1')
      .update(rawAccessToken, 'utf8')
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
    userAgentHeader?: string,
  ): Promise<IssuedAuthTokens> {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.prisma.adminUser.findUnique({ where: { email } });
    const now = new Date();

    const isTemporarilyLocked = Boolean(user?.lockedUntil && user.lockedUntil > now);
    const candidateHash =
      user && !isTemporarilyLocked ? user.passwordHash : await DUMMY_ARGON2_HASH_PROMISE;

    let passwordValid = false;
    try {
      passwordValid = await argon2.verify(candidateHash, password);
    } catch {
      passwordValid = false;
    }

    if (isTemporarilyLocked) {
      throw new HttpException(
        {
          ok: false,
          error: 'ACCOUNT_TEMPORARILY_LOCKED',
          message:
            'Tài khoản đang tạm khóa 5 phút do nhập sai mật khẩu liên tiếp. Vui lòng thử lại sau ít phút.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (!user || !user.isActive || !passwordValid) {
      if (user && user.isActive) {
        const nextCount = (user.failedLoginCount ?? 0) + 1;
        const lockTriggered = nextCount >= MAX_FAILED_LOGIN_ATTEMPTS;
        await this.prisma.adminUser
          .update({
            where: { id: user.id },
            data: {
              failedLoginCount: lockTriggered ? 0 : nextCount,
              lockedUntil: lockTriggered ? new Date(Date.now() + ACCOUNT_LOCKOUT_MS) : null,
            },
          })
          .catch(() => undefined);
      }
      throw new UnauthorizedException({
        error: 'INVALID_CREDENTIALS',
        message: 'Email hoặc mật khẩu không chính xác.',
      });
    }

    if ((user.failedLoginCount ?? 0) > 0 || user.lockedUntil !== null) {
      await this.prisma.adminUser
        .update({
          where: { id: user.id },
          data: { failedLoginCount: 0, lockedUntil: null },
        })
        .catch(() => undefined);
    }

    const rawAccessToken = generateRandomToken(32);
    const tokenHash = sha256Hex(rawAccessToken);
    const rawRefreshToken = generateRandomToken(32);
    const refreshTokenHash = sha256Hex(rawRefreshToken);
    const csrfToken = this.deriveCsrfToken(rawAccessToken);
    const csrfTokenHash = sha256Hex(csrfToken);

    const accessExpiresAt = new Date(now.getTime() + this.env.accessTokenTtlMinutes * 60 * 1000);
    const refreshExpiresAt = new Date(now.getTime() + this.env.sessionTtlHours * 3600 * 1000);
    const { userAgentHash, deviceLabel } = normalizeUserAgent(userAgentHeader);

    await this.prisma.adminSession.create({
      data: {
        adminId: user.id,
        tokenHash,
        accessExpiresAt,
        refreshTokenHash,
        prevRefreshTokenHash: null,
        csrfTokenHash,
        userAgentHash,
        deviceLabel,
        lastUsedAt: now,
        expiresAt: refreshExpiresAt,
      },
    });

    return {
      rawAccessToken,
      rawRefreshToken,
      csrfToken,
      accessExpiresAt,
      refreshExpiresAt,
      admin: { id: user.id, email: user.email },
    };
  }

  async validateSessionToken(
    rawAccessToken: string | undefined,
    userAgentHeader?: string,
  ): Promise<AuthenticatedSessionContext> {
    if (!rawAccessToken || rawAccessToken.length < 24 || rawAccessToken.length > 128) {
      throw new UnauthorizedException({
        error: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
      });
    }

    const tokenHash = sha256Hex(rawAccessToken);
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { admin: true },
    });

    const now = new Date();
    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= now ||
      session.accessExpiresAt <= now ||
      !session.admin.isActive
    ) {
      throw new UnauthorizedException({
        error: 'ACCESS_TOKEN_EXPIRED',
        message: 'Phiên truy cập đã hết hạn.',
      });
    }

    if (session.userAgentHash) {
      const { userAgentHash: incomingUaHash } = normalizeUserAgent(userAgentHeader);
      if (!timingSafeEqualHex(incomingUaHash, session.userAgentHash)) {
        throw new UnauthorizedException({
          error: 'SESSION_FINGERPRINT_MISMATCH',
          message: 'Phiên đăng nhập không khớp với trình duyệt hiện tại. Vui lòng đăng nhập lại.',
        });
      }
    }

    const csrfToken = this.deriveCsrfToken(rawAccessToken);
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

  async refreshSession(
    rawRefreshToken: string | undefined,
    userAgentHeader?: string,
  ): Promise<IssuedAuthTokens> {
    if (!rawRefreshToken || rawRefreshToken.length < 24 || rawRefreshToken.length > 128) {
      throw new UnauthorizedException({
        error: 'REFRESH_TOKEN_MISSING',
        message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      });
    }

    const incomingRefreshHash = sha256Hex(rawRefreshToken);
    const session = await this.prisma.adminSession.findFirst({
      where: {
        OR: [
          { refreshTokenHash: incomingRefreshHash },
          { prevRefreshTokenHash: incomingRefreshHash },
        ],
      },
      include: { admin: true },
    });

    const now = new Date();
    if (!session) {
      throw new UnauthorizedException({
        error: 'INVALID_REFRESH_TOKEN',
        message: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.',
      });
    }

    // Theft / Replay Defense: if an already-rotated Refresh Token is replayed, kill the whole session immediately
    if (
      session.prevRefreshTokenHash &&
      timingSafeEqualHex(incomingRefreshHash, session.prevRefreshTokenHash)
    ) {
      await this.prisma.adminSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { revokedAt: now, revokeReason: 'TOKEN_REUSE_DETECTED' },
      });
      throw new UnauthorizedException({
        error: 'TOKEN_REUSE_DETECTED',
        message:
          'Phát hiện mã làm mới phiên cũ bị sử dụng lại. Hệ thống đã khóa khẩn cấp phiên này để bảo vệ tài khoản.',
      });
    }

    if (session.revokedAt !== null || session.expiresAt <= now || !session.admin.isActive) {
      throw new UnauthorizedException({
        error: 'SESSION_EXPIRED',
        message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      });
    }

    if (session.userAgentHash) {
      const { userAgentHash: incomingUaHash } = normalizeUserAgent(userAgentHeader);
      if (!timingSafeEqualHex(incomingUaHash, session.userAgentHash)) {
        throw new UnauthorizedException({
          error: 'SESSION_FINGERPRINT_MISMATCH',
          message: 'Phiên đăng nhập không khớp với trình duyệt hiện tại. Vui lòng đăng nhập lại.',
        });
      }
    }

    const rawAccessToken = generateRandomToken(32);
    const nextTokenHash = sha256Hex(rawAccessToken);
    const nextRawRefreshToken = generateRandomToken(32);
    const nextRefreshTokenHash = sha256Hex(nextRawRefreshToken);
    const csrfToken = this.deriveCsrfToken(rawAccessToken);
    const csrfTokenHash = sha256Hex(csrfToken);
    const accessExpiresAt = new Date(now.getTime() + this.env.accessTokenTtlMinutes * 60 * 1000);

    const updated = await this.prisma.adminSession.updateMany({
      where: {
        id: session.id,
        refreshTokenHash: incomingRefreshHash,
        revokedAt: null,
      },
      data: {
        tokenHash: nextTokenHash,
        accessExpiresAt,
        prevRefreshTokenHash: incomingRefreshHash,
        refreshTokenHash: nextRefreshTokenHash,
        csrfTokenHash,
        lastUsedAt: now,
      },
    });

    if (updated.count === 0) {
      throw new UnauthorizedException({
        error: 'CONCURRENT_REFRESH_CONFLICT',
        message: 'Phiên đang được làm mới. Vui lòng thử lại.',
      });
    }

    return {
      rawAccessToken,
      rawRefreshToken: nextRawRefreshToken,
      csrfToken,
      accessExpiresAt,
      refreshExpiresAt: session.expiresAt,
      admin: {
        id: session.admin.id,
        email: session.admin.email,
      },
    };
  }

  async listActiveSessions(
    adminId: string,
    currentSessionId: string,
  ): Promise<ActiveSessionInfoDto[]> {
    const now = new Date();
    const rows = await this.prisma.adminSession.findMany({
      where: {
        adminId,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: [{ lastUsedAt: 'desc' }, { createdAt: 'desc' }],
      take: 25,
    });

    return rows.map((row) => ({
      id: row.id,
      deviceLabel: row.deviceLabel,
      createdAt: row.createdAt.toISOString(),
      lastUsedAt: row.lastUsedAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      isCurrent: row.id === currentSessionId,
    }));
  }

  async revokeSessionById(sessionId: string, reason = 'LOGOUT'): Promise<void> {
    await this.prisma.adminSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date(), revokeReason: reason },
    });
  }

  async revokeOtherSessions(
    adminId: string,
    currentSessionId: string,
  ): Promise<{ revokedCount: number }> {
    const res = await this.prisma.adminSession.updateMany({
      where: {
        adminId,
        id: { not: currentSessionId },
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokeReason: 'REVOKED_BY_ADMIN',
      },
    });
    return { revokedCount: res.count };
  }

  async changePassword(params: {
    adminId: string;
    currentSessionId: string;
    currentPassword: string;
    newPassword: string;
  }): Promise<{ revokedOtherSessions: number }> {
    if (params.currentPassword === params.newPassword) {
      throw new BadRequestException({
        error: 'PASSWORD_UNCHANGED',
        message: 'Mật khẩu mới phải khác mật khẩu đang dùng.',
      });
    }

    const user = await this.prisma.adminUser.findUnique({ where: { id: params.adminId } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        error: 'UNAUTHORIZED',
        message: 'Tài khoản không hợp lệ.',
      });
    }

    let validCurrent = false;
    try {
      validCurrent = await argon2.verify(user.passwordHash, params.currentPassword);
    } catch {
      validCurrent = false;
    }

    if (!validCurrent) {
      throw new UnauthorizedException({
        error: 'INVALID_CURRENT_PASSWORD',
        message: 'Mật khẩu hiện tại không đúng.',
      });
    }

    const nextPasswordHash = await this.hashPassword(params.newPassword);
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      await tx.adminUser.update({
        where: { id: user.id },
        data: {
          passwordHash: nextPasswordHash,
          passwordChangedAt: now,
          failedLoginCount: 0,
          lockedUntil: null,
        },
      });

      const revoked = await tx.adminSession.updateMany({
        where: {
          adminId: user.id,
          id: { not: params.currentSessionId },
          revokedAt: null,
        },
        data: {
          revokedAt: now,
          revokeReason: 'PASSWORD_CHANGED',
        },
      });

      return { revokedOtherSessions: revoked.count };
    });
  }

  setAuthCookies(res: Response, tokens: IssuedAuthTokens): void {
    res.cookie(this.env.sessionCookieName, tokens.rawAccessToken, {
      httpOnly: true,
      secure: this.env.isProduction,
      sameSite: 'lax',
      path: '/',
      expires: tokens.accessExpiresAt,
    });
    res.cookie(this.env.refreshCookieName, tokens.rawRefreshToken, {
      httpOnly: true,
      secure: this.env.isProduction,
      sameSite: 'lax',
      path: '/',
      expires: tokens.refreshExpiresAt,
    });
  }

  clearAuthCookies(res: Response): void {
    res.clearCookie(this.env.sessionCookieName, {
      httpOnly: true,
      secure: this.env.isProduction,
      sameSite: 'lax',
      path: '/',
    });
    res.clearCookie(this.env.refreshCookieName, {
      httpOnly: true,
      secure: this.env.isProduction,
      sameSite: 'lax',
      path: '/',
    });
  }
}
