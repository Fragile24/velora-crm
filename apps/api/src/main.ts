import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule, ObserveInstrument } from './app.module.js';
import {
  SESSION_COOKIE_NAME,
  SESSION_TOKEN_HEADER,
} from './auth/auth.constants.js';
import { TENANT_ID_HEADER, TENANT_SLUG_HEADER } from './tenancy/tenant.guard.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
    // Stripe signs the exact request bytes, so keep the raw body for webhooks.
    rawBody: true,
  });

  app.disable('x-powered-by');
  const trustProxy = process.env.TRUST_PROXY?.trim() || '1';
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
    .map((origin) => origin.trim().replace(/\/+$/, '').toLowerCase())
    .filter(Boolean);
  const corsOrigin =
    rawCorsOrigins.length <= 1
      ? (rawCorsOrigins[0] ?? 'http://localhost:3000')
      : rawCorsOrigins;
  const allowedCsrfOrigins = new Set(rawCorsOrigins);

  app.use(
    (
      req: {
        method: string;
        headers: Record<string, string | string[] | undefined>;
      },
      res: {
        status: (code: number) => { json: (body: unknown) => void };
      },
      next: () => void,
    ) => {
      if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        next();
        return;
      }
      const header = (name: string): string | undefined => {
        const value = req.headers[name.toLowerCase()];
        return Array.isArray(value) ? value[0] : value;
      };
      const contentType = header('content-type')?.toLowerCase() ?? '';
      if (contentType.includes('application/x-www-form-urlencoded')) {
        res.status(415).json({
          statusCode: 415,
          message: 'Form submissions are not supported. Send JSON instead.',
        });
        return;
      }
      const hasSessionCookie = Boolean(
        header('cookie')?.includes(`${SESSION_COOKIE_NAME}=`),
      );
      if (!hasSessionCookie || header(SESSION_TOKEN_HEADER)) {
        next();
        return;
      }
      const origin = header('origin')?.trim().replace(/\/+$/, '').toLowerCase();
      const fetchSite = header('sec-fetch-site')?.trim().toLowerCase();
      const originAllowed = Boolean(origin && allowedCsrfOrigins.has(origin));
      const fetchSiteAllowed =
        !origin && (fetchSite === 'same-origin' || fetchSite === 'none');
      if (!originAllowed && !fetchSiteAllowed) {
        res.status(403).json({
          statusCode: 403,
          message:
            'Request blocked because it did not come from an approved origin.',
        });
        return;
      }
      next();
    },
  );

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
