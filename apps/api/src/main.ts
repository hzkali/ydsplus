import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { config } from './config.js';

async function bootstrap() {
  // rawBody: Stripe webhook imza doğrulaması ham gövdeye ihtiyaç duyar
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.enableCors({ origin: [config.webUrl, config.adminUrl] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableShutdownHooks();
  await app.listen(config.port);
  console.log(`YDS Plus API http://localhost:${config.port}`);
}

bootstrap();
