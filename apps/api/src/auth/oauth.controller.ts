import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  Controller,
  ForbiddenException,
  Get,
  Header,
  Logger,
  Param,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { RateLimit } from '../common/rate-limit/rate-limit.decorator.js';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import {
  clearOAuthStateCookie,
  parseOAuthState,
  readCookieValue,
  sanitizeRedirectPath,
  setOAuthStateCookie,
  setSessionCookie,
  type OAuthProviderKey,
  type OAuthStatePayload,
} from './cookies.util.js';
import { OAUTH_STATE_COOKIE_NAME } from './auth.constants.js';
import { getWebAppUrl } from './oauth.config.js';
import { OAuthFlowError, OAuthService } from './oauth.service.js';
import { describeDevice, getClientIp } from './session.util.js';

function parseProvider(value: string): OAuthProviderKey | null {
  return value === 'google' || value === 'microsoft' ? value : null;
}

function readUserAgent(request: Request): string | null {
  const header = request.headers['user-agent'];
  return (Array.isArray(header) ? header[0] : header)?.slice(0, 500) ?? null;
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

@PublicTenant()
@Controller('auth/oauth')
export class OAuthController {
  private readonly logger = new Logger(OAuthController.name);

  constructor(private readonly oauthService: OAuthService) {}

  @Get('providers')
  @Header('Cache-Control', 'no-store')
  providers() {
    return this.oauthService.availability();
  }

  @Get(':provider/start')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 30, windowMs: 60_000, keyPrefix: 'oauth:start' })
  @Header('Cache-Control', 'no-store')
  start(
    @Param('provider') providerParam: string,
    @Query('tenantSlug') tenantSlug: string | undefined,
    @Query('redirect') redirect: string | undefined,
    @Res() response: Response,
  ): void {
    const provider = parseProvider(providerParam);
    if (!provider) {
      this.redirectError(response, 'oauth_failed');
      return;
    }

    if (!this.oauthService.availability()[provider]) {
      this.redirectError(response, 'oauth_not_configured');
      return;
    }

    const state = randomBytes(24).toString('hex');
    const codeVerifier = randomBytes(32).toString('base64url');
    const codeChallenge = createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    const payload: OAuthStatePayload = {
      state,
      provider,
      tenantSlug:
        typeof tenantSlug === 'string' && tenantSlug.trim()
          ? tenantSlug.trim().toLowerCase().slice(0, 100)
          : null,
      redirectPath: sanitizeRedirectPath(redirect),
      codeVerifier,
    };

    setOAuthStateCookie(response, payload);
    response.redirect(
      this.oauthService.buildAuthorizationUrl(provider, state, codeChallenge),
    );
  }

  @Get(':provider/callback')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 30, windowMs: 60_000, keyPrefix: 'oauth:callback' })
  @Header('Cache-Control', 'no-store')
  async callback(
    @Param('provider') providerParam: string,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') providerError: string | undefined,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const stored = parseOAuthState(
      readCookieValue(request.headers, OAUTH_STATE_COOKIE_NAME),
    );
    clearOAuthStateCookie(response);

    const provider = parseProvider(providerParam);
    if (providerError) {
      this.redirectError(response, 'oauth_denied');
      return;
    }
    if (!provider) {
      this.redirectError(response, 'oauth_failed');
      return;
    }
    if (
      !stored ||
      stored.provider !== provider ||
      !state ||
      !safeEqualStrings(stored.state, state)
    ) {
      this.redirectError(response, 'oauth_state_invalid');
      return;
    }
    if (!code) {
      this.redirectError(response, 'oauth_failed');
      return;
    }

    const userAgent = readUserAgent(request);
    let redirectUrl: string;
    try {
      const baseUrl = new URL(getWebAppUrl());
      const target = new URL(stored.redirectPath, baseUrl);
      if (target.origin !== baseUrl.origin) {
        throw new Error('OAuth redirect left the web app origin');
      }
      redirectUrl = target.toString();
    } catch {
      this.redirectError(response, 'oauth_state_invalid');
      return;
    }
    try {
      const result = await this.oauthService.completeSignIn(
        provider,
        code,
        stored,
        {
          ipAddress: getClientIp(request.headers, request.ip),
          userAgent,
          deviceLabel: describeDevice(userAgent),
        },
      );

      setSessionCookie(response, result.token);
      response.redirect(redirectUrl);
    } catch (error) {
      if (error instanceof OAuthFlowError) {
        this.redirectError(response, error.code);
        return;
      }
      if (error instanceof ForbiddenException) {
        this.redirectError(response, 'oauth_no_workspace');
        return;
      }
      if (error instanceof ServiceUnavailableException) {
        this.redirectError(response, 'oauth_unavailable');
        return;
      }
      this.logger.error(
        `Unexpected ${provider} OAuth callback failure`,
        error instanceof Error ? error.stack : undefined,
      );
      this.redirectError(response, 'oauth_failed');
    }
  }

  private redirectError(response: Response, code: string): void {
    const url = new URL('/signin', getWebAppUrl());
    url.searchParams.set('error', code);
    response.redirect(url.toString());
  }
}
