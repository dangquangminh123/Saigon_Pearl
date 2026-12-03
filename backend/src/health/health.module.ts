import { Controller, Get, HttpStatus, Module, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';

@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  health() {
    return { ok: true, status: 'up' };
  }

  @Get('ready')
  async ready(@Res({ passthrough: true }) res: Response) {
    try {
      await this.prisma.checkReady();
      return { ok: true, status: 'ready' };
    } catch {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
      return { ok: false, status: 'unready' };
    }
  }
}

@Module({
  controllers: [HealthController],
})
export class HealthModule {}
