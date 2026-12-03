import { Global, Module } from '@nestjs/common';
import { RateLimitGuard } from '../common/guards/rate-limit.guard';
import { AuthController } from './auth.controller';
import { AdminSessionGuard, OriginCsrfGuard } from './auth.guards';
import { AuthService } from './auth.service';

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, AdminSessionGuard, OriginCsrfGuard, RateLimitGuard],
  exports: [AuthService, AdminSessionGuard, OriginCsrfGuard, RateLimitGuard],
})
export class AuthModule {}
