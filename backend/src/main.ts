import 'dotenv/config';
import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureNestApp } from './bootstrap-app';
import { loadEnvConfig } from './config/env.config';

async function bootstrap(): Promise<void> {
  const env = loadEnvConfig(process.env);
  const app = await NestFactory.create(AppModule, {
    logger: env.isProduction ? ['error', 'warn', 'log'] : ['error', 'warn', 'log', 'debug'],
  });

  configureNestApp(app);
  app.enableShutdownHooks();

  await app.listen(env.port, '0.0.0.0');
  Logger.log(
    `Saigon Purrs API listening on 0.0.0.0:${env.port} (prefix /api/v1, allowed Origin: ${env.frontendOrigin})`,
    'Bootstrap',
  );
}

void bootstrap();
