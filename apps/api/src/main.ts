import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { SESSION_TOKEN_HEADER } from './auth/auth.constants.js';
import { TENANT_ID_HEADER, TENANT_SLUG_HEADER } from './tenancy/tenant.guard.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
    // Stripe signs the exact request bytes, so keep the raw body for webhooks.
    rawBody: true,
  });

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      TENANT_ID_HEADER,
      TENANT_SLUG_HEADER,
      SESSION_TOKEN_HEADER,
    ],
    exposedHeaders: ['Content-Disposition'],
  });

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
}

await bootstrap();
