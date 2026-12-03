import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { APP_ENV_CONFIG, loadEnvConfig } from './config/env.config';
import { ContentModule } from './content/content.module';
import { HealthModule } from './health/health.module';
import { MediaModule } from './media/media.module';
import { NewsModule } from './news/news.module';
import { PrismaModule } from './prisma/prisma.service';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    HealthModule,
    NewsModule,
    MediaModule,
    ContentModule,
  ],
  providers: [
    {
      provide: APP_ENV_CONFIG,
      useFactory: () => loadEnvConfig(process.env),
    },
  ],
  exports: [APP_ENV_CONFIG],
})
export class AppModule {}
