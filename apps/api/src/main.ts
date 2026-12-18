import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule, ObserveInstrument } from './app.module.js';
import { SESSION_TOKEN_HEADER } from './auth/auth.constants.js';
import { TENANT_ID_HEADER, TENANT_SLUG_HEADER } from './tenancy/tenant.guard.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
    // Stripe signs the exact request bytes, so keep the raw body for webhooks.
    rawBody: true,
  });

  app.disable('x-powered-by');
  const trustProxy = process.env.TRUST_PROXY?.trim();
  if (trustProxy) {
    if (trustProxy === 'true') {
      app.set('trust proxy', 1);
    } else if (/^\d+$/.test(trustProxy)) {
      app.set('trust proxy', Number(trustProxy));
    } else if (trustProxy !== 'false') {
      app.set('trust proxy', trustProxy);
    }
  }

  app.useBodyParser('json', { limit: '256kb' });
  app.useBodyParser('urlencoded', { limit: '256kb', extended: true });

  app.use(
    (
      _req: unknown,
      res: { setHeader: (name: string, value: string) => void },
      next: () => void,
    ) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Referrer-Policy', 'no-referrer');
      next();
    },
  );

  const rawCorsOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const corsOrigin =
    rawCorsOrigins.length <= 1
      ? (rawCorsOrigins[0] ?? 'http://localhost:3000')
      : rawCorsOrigins;

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: corsOrigin,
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
  app.enableShutdownHooks();
  await app.listen(port);
}

await bootstrap();
