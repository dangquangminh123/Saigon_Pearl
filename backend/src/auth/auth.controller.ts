import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { RateLimit, RateLimitGuard } from '../common/guards/rate-limit.guard';
import { APP_ENV_CONFIG, type AppEnvConfig } from '../config/env.config';
import { ChangePasswordDto, LoginDto } from './auth.dto';
import {
  AdminSessionGuard,
  OriginCsrfGuard,
  SkipCsrfToken,
  type AdminRequest,
} from './auth.guards';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    @Inject(APP_ENV_CONFIG) private readonly env: AppEnvConfig,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @SkipCsrfToken()
  @UseGuards(RateLimitGuard, OriginCsrfGuard)
  @RateLimit({ keyPrefix: 'auth_login', limit: 10, windowMs: 10 * 60 * 1000 })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const uaHeader =
      typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined;
    const result = await this.authService.login(dto.email, dto.password, uaHeader);
    this.authService.setAuthCookies(res, result);
    return {
      ok: true,
      admin: result.admin,
      csrfToken: result.csrfToken,
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @SkipCsrfToken()
  @UseGuards(RateLimitGuard, OriginCsrfGuard)
  @RateLimit({ keyPrefix: 'auth_refresh', limit: 30, windowMs: 5 * 60 * 1000 })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const rawRefresh = req.cookies?.[this.env.refreshCookieName];
    const uaHeader =
      typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined;

    try {
      const result = await this.authService.refreshSession(
        typeof rawRefresh === 'string' ? rawRefresh : undefined,
        uaHeader,
      );
      this.authService.setAuthCookies(res, result);
      return {
        ok: true,
        admin: result.admin,
        csrfToken: result.csrfToken,
      };
    } catch (err) {
      this.authService.clearAuthCookies(res);
      throw err;
    }
  }

  @Get('me')
  @UseGuards(AdminSessionGuard)
  me(@Req() req: AdminRequest) {
    const ctx = req.adminAuth!;
    return {
      ok: true,
      admin: ctx.admin,
      csrfToken: ctx.csrfToken,
    };
  }

  @Get('sessions')
  @UseGuards(AdminSessionGuard)
  async sessions(@Req() req: AdminRequest) {
    const ctx = req.adminAuth!;
    const items = await this.authService.listActiveSessions(ctx.admin.id, ctx.sessionId);
    return {
      ok: true,
      items,
    };
  }

  @Post('revoke-others')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminSessionGuard, OriginCsrfGuard, RateLimitGuard)
  @RateLimit({ keyPrefix: 'auth_revoke_others', limit: 10, windowMs: 5 * 60 * 1000 })
  async revokeOthers(@Req() req: AdminRequest) {
    const ctx = req.adminAuth!;
    const { revokedCount } = await this.authService.revokeOtherSessions(
      ctx.admin.id,
      ctx.sessionId,
    );
    return {
      ok: true,
      revokedCount,
    };
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminSessionGuard, OriginCsrfGuard, RateLimitGuard)
  @RateLimit({ keyPrefix: 'auth_change_password', limit: 6, windowMs: 10 * 60 * 1000 })
  async changePassword(@Req() req: AdminRequest, @Body() dto: ChangePasswordDto) {
    const ctx = req.adminAuth!;
    const { revokedOtherSessions } = await this.authService.changePassword({
      adminId: ctx.admin.id,
      currentSessionId: ctx.sessionId,
      currentPassword: dto.currentPassword,
      newPassword: dto.newPassword,
    });
    return {
      ok: true,
      revokedOtherSessions,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminSessionGuard, OriginCsrfGuard)
  async logout(@Req() req: AdminRequest, @Res({ passthrough: true }) res: Response) {
    const ctx = req.adminAuth!;
    await this.authService.revokeSessionById(ctx.sessionId, 'LOGOUT');
    this.authService.clearAuthCookies(res);
    return { ok: true };
  }
}
