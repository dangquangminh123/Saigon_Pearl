import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { sha256Hex, timingSafeEqualHex } from '../common/security/crypto.util';
import type { AppEnvConfig } from '../config/env.config';
import { APP_ENV_CONFIG, AuthService, type AuthenticatedSessionContext } from './auth.service';

export interface AdminRequest extends Request {
  adminAuth?: AuthenticatedSessionContext;
}

export const SKIP_CSRF_TOKEN_KEY = 'sp_skip_csrf_token';
export const SkipCsrfToken = () => SetMetadata(SKIP_CSRF_TOKEN_KEY, true);

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    @Inject(APP_ENV_CONFIG) private readonly env: AppEnvConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const rawToken = req.cookies?.[this.env.sessionCookieName];
    const uaHeader =
      typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined;
    req.adminAuth = await this.authService.validateSessionToken(
      typeof rawToken === 'string' ? rawToken : undefined,
      uaHeader,
    );
    return true;
  }
}

@Injectable()
export class OriginCsrfGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(APP_ENV_CONFIG) private readonly env: AppEnvConfig,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
      return true;
    }

    // 1. Strict exact Origin validation on ALL mutating requests (including login)
    const originHeader = req.headers.origin;
    if (typeof originHeader !== 'string' || originHeader.trim() !== this.env.frontendOrigin) {
      throw new ForbiddenException({
        error: 'INVALID_ORIGIN',
        message: 'Yêu cầu bị từ chối do nguồn gửi (Origin) không hợp lệ.',
      });
    }

    // 2. Session-bound CSRF token verification on authenticated mutations
    const skipCsrfToken = this.reflector.getAllAndOverride<boolean>(SKIP_CSRF_TOKEN_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipCsrfToken) {
      return true;
    }

    const csrfHeader = req.headers['x-csrf-token'];
    const sessionCtx = req.adminAuth;
    if (
      !sessionCtx ||
      typeof csrfHeader !== 'string' ||
      csrfHeader.length < 24 ||
      csrfHeader.length > 128
    ) {
      throw new ForbiddenException({
        error: 'INVALID_CSRF_TOKEN',
        message: 'Thiếu hoặc sai mã bảo vệ CSRF. Vui lòng tải lại trang.',
      });
    }

    const incomingHash = sha256Hex(csrfHeader);
    if (!timingSafeEqualHex(incomingHash, sessionCtx.csrfTokenHash)) {
      throw new ForbiddenException({
        error: 'INVALID_CSRF_TOKEN',
        message: 'Mã bảo vệ CSRF không khớp với phiên đăng nhập.',
      });
    }

    return true;
  }
}
