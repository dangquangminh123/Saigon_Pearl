import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { RateLimit, RateLimitGuard } from '../common/guards/rate-limit.guard';
import { LoginDto } from './auth.dto';
import { AdminSessionGuard, OriginCsrfGuard, SkipCsrfToken, type AdminRequest } from './auth.guards';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @SkipCsrfToken()
  @UseGuards(RateLimitGuard, OriginCsrfGuard)
  @RateLimit({ keyPrefix: 'auth_login', limit: 8, windowMs: 10 * 60 * 1000 })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto.email, dto.password);
    this.authService.setSessionCookie(res, result.rawSessionToken, result.expiresAt);
    return {
      ok: true,
      admin: result.admin,
      csrfToken: result.csrfToken,
    };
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

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminSessionGuard, OriginCsrfGuard)
  async logout(@Req() req: AdminRequest, @Res({ passthrough: true }) res: Response) {
    const ctx = req.adminAuth!;
    await this.authService.revokeSessionById(ctx.sessionId);
    this.authService.clearSessionCookie(res);
    return { ok: true };
  }
}
