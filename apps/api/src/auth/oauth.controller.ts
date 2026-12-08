import { randomBytes } from 'node:crypto';
import {
  Controller,
  ForbiddenException,
  Get,
  Header,
  Param,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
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

@PublicTenant()
@Controller('auth/oauth')
export class OAuthController {
  constructor(private readonly oauthService: OAuthService) {}

  @Get('providers')
  @Header('Cache-Control', 'no-store')
  providers() {
    return this.oauthService.availability();
  }

  @Get(':provider/start')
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
    const payload: OAuthStatePayload = {
      state,
      provider,
      tenantSlug:
        typeof tenantSlug === 'string' && tenantSlug.trim()
          ? tenantSlug.trim().toLowerCase().slice(0, 100)
          : null,
      redirectPath: sanitizeRedirectPath(redirect),
    };

    setOAuthStateCookie(response, payload);
    response.redirect(this.oauthService.buildAuthorizationUrl(provider, state));
  }

  @Get(':provider/callback')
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
      stored.state !== state
    ) {
      this.redirectError(response, 'oauth_state_invalid');
      return;
    }
    if (!code) {
      this.redirectError(response, 'oauth_failed');
      return;
    }

    const userAgent = readUserAgent(request);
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
      response.redirect(`${getWebAppUrl()}${stored.redirectPath}`);
    } catch (error) {
      if (error instanceof OAuthFlowError) {
        this.redirectError(response, error.code);
        return;
      }
      if (error instanceof ForbiddenException) {
        this.redirectError(response, 'oauth_no_workspace');
        return;
      }
      this.redirectError(response, 'oauth_failed');
    }
  }

  private redirectError(response: Response, code: string): void {
    const url = new URL('/signin', getWebAppUrl());
    url.searchParams.set('error', code);
    response.redirect(url.toString());
  }
}
