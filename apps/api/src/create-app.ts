import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { config } from './config.js';

/** Hem bağımsız sunucu (main.ts) hem Vercel (serverless.ts) aynı ayarlarla başlar. */
export async function createApp() {
  // rawBody: Stripe webhook imza doğrulaması ham gövdeye ihtiyaç duyar
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.enableCors({ origin: [config.webUrl, config.adminUrl] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  return app;
}
