import {
  ForbiddenException,
  Injectable,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { OAuthProvider } from '../generated/prisma/client.js';
import type { AuthRequestMeta } from './dto/auth.dto.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import type { OAuthProviderKey, OAuthStatePayload } from './cookies.util.js';
import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import {
  PlatformLaunchService,
  siteNotReleasedException,
} from '../platform-admin/platform-launch.service.js';
import { normalizeEmail } from './password.util.js';
import {
  buildOAuthAuthorizationUrl,
  getGoogleConfig,
  getMicrosoftConfig,
  isOAuthProviderEnabled,
} from './oauth.config.js';

interface OAuthProfile {
  providerAccountId: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

const OAUTH_FETCH_TIMEOUT_MS = 10_000;
const MICROSOFT_CONSUMER_TENANT_ID = '9188040d-6c67-4c5b-b112-36a304b66dad';

function decodeJwtPayload(idToken: unknown): Record<string, unknown> | null {
  if (typeof idToken !== 'string') return null;
  const parts = idToken.split('.');
  if (parts.length < 2) return null;
  try {
    const json = Buffer.from(parts[1], 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export class OAuthFlowError extends Error {
  constructor(
    public readonly code: string,
    message = 'OAuth sign-in failed',
  ) {
    super(message);
    this.name = 'OAuthFlowError';
  }
}

function isEnabled(provider: OAuthProviderKey): boolean {
  return isOAuthProviderEnabled(provider);
}

async function readJson(
  response: Response,
  code: string,
): Promise<Record<string, unknown>> {
  if (!response.ok) {
    throw new OAuthFlowError(code);
  }
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    throw new OAuthFlowError(code);
  }
}

async function exchangeGoogleCode(
  code: string,
  codeVerifier?: string,
): Promise<OAuthProfile> {
  const config = getGoogleConfig();
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    signal: AbortSignal.timeout(OAUTH_FETCH_TIMEOUT_MS),
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: config.redirectUri,
      ...(codeVerifier ? { code_verifier: codeVerifier } : {}),
    }).toString(),
  });
  const tokens = await readJson(tokenResponse, 'oauth_failed');
  const accessToken =
    typeof tokens.access_token === 'string' ? tokens.access_token : '';

  if (!accessToken) throw new OAuthFlowError('oauth_failed');

  const profileResponse = await fetch(
    'https://openidconnect.googleapis.com/v1/userinfo',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(OAUTH_FETCH_TIMEOUT_MS),
    },
  );
  const profile = await readJson(profileResponse, 'oauth_failed');

  const providerAccountId = typeof profile.sub === 'string' ? profile.sub : '';
  const email = normalizeEmail(profile.email);
  const verified =
    profile.email_verified === true || profile.email_verified === 'true';

  if (!providerAccountId) throw new OAuthFlowError('oauth_failed');
  if (!email || !verified) {
    throw new OAuthFlowError('oauth_email_unverified');
  }

  return {
    providerAccountId,
    email,
    emailVerified: true,
    name:
      typeof profile.name === 'string' && profile.name.trim()
        ? profile.name.trim()
        : email.split('@')[0],
  };
}

async function exchangeMicrosoftCode(
  code: string,
  codeVerifier?: string,
): Promise<OAuthProfile> {
  const config = getMicrosoftConfig();
  const tokenResponse = await fetch(
    `https://login.microsoftonline.com/${encodeURIComponent(config.tenantId)}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(OAUTH_FETCH_TIMEOUT_MS),
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: config.redirectUri,
        scope: 'openid profile email User.Read',
        ...(codeVerifier ? { code_verifier: codeVerifier } : {}),
      }).toString(),
    },
  );
  const tokens = await readJson(tokenResponse, 'oauth_failed');
  const accessToken =
    typeof tokens.access_token === 'string' ? tokens.access_token : '';

  if (!accessToken) throw new OAuthFlowError('oauth_failed');

  const idClaims = decodeJwtPayload(tokens.id_token);

  const profileResponse = await fetch(
    'https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(OAUTH_FETCH_TIMEOUT_MS),
    },
  );
  const profile = await readJson(profileResponse, 'oauth_failed');

  const providerAccountId = typeof profile.id === 'string' ? profile.id : '';
  const claimEmail = normalizeEmail(idClaims?.email);
  const graphEmail = normalizeEmail(profile.mail ?? profile.userPrincipalName);
  const email = claimEmail ?? graphEmail;
  const emailFromIdToken = Boolean(claimEmail);

  const configuredTenant = config.tenantId.toLowerCase();
  const isSingleConfiguredTenant =
    configuredTenant !== 'common' &&
    configuredTenant !== 'organizations' &&
    configuredTenant !== 'consumers';
  const tokenTenantId =
    typeof idClaims?.tid === 'string' ? idClaims.tid.toLowerCase() : '';
  const singleTenantVerified = Boolean(
    isSingleConfiguredTenant &&
      tokenTenantId &&
      tokenTenantId === configuredTenant,
  );
  const emailVerified = Boolean(
    emailFromIdToken &&
      (singleTenantVerified ||
        tokenTenantId === MICROSOFT_CONSUMER_TENANT_ID ||
        idClaims?.xms_edov === true ||
        idClaims?.xms_edov === 1 ||
        idClaims?.xms_edov === '1' ||
        idClaims?.email_verified === true ||
        idClaims?.email_verified === 'true'),
  );

  if (!providerAccountId) throw new OAuthFlowError('oauth_failed');
  if (!email) throw new OAuthFlowError('oauth_email_unverified');

  return {
    providerAccountId,
    email,
    emailVerified,
    name:
      typeof profile.displayName === 'string' && profile.displayName.trim()
        ? profile.displayName.trim()
        : email.split('@')[0],
  };
}

@Injectable()
export class OAuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly authService: AuthService,
    @Optional() private readonly launchService?: PlatformLaunchService,
  ) {}

  availability() {
    return {
      google: isEnabled('google'),
      microsoft: isEnabled('microsoft'),
    };
  }

  buildAuthorizationUrl(
    provider: OAuthProviderKey,
    state: string,
    codeChallenge?: string,
  ): string {
    if (!isEnabled(provider)) {
      throw new ServiceUnavailableException(
        'This sign-in provider is not configured',
      );
    }
    return buildOAuthAuthorizationUrl(provider, state, codeChallenge);
  }

  async completeSignIn(
    provider: OAuthProviderKey,
    code: string,
    state: OAuthStatePayload,
    meta: AuthRequestMeta,
  ) {
    if (!isEnabled(provider)) {
      throw new OAuthFlowError('oauth_not_configured');
    }

    const profile =
      provider === 'google'
        ? await exchangeGoogleCode(code, state.codeVerifier)
        : await exchangeMicrosoftCode(code, state.codeVerifier);
    const providerEnum: OAuthProvider =
      provider === 'google' ? 'GOOGLE' : 'MICROSOFT';

    if (
      this.launchService &&
      !isPlatformAdmin(profile.email) &&
      !(await this.launchService.isSiteReleased())
    ) {
      throw siteNotReleasedException();
    }

    let user;
    try {
      user = await this.authRepository.resolveOAuthUser({
        provider: providerEnum,
        providerAccountId: profile.providerAccountId,
        email: profile.email,
        emailVerified: profile.emailVerified,
      });
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw new OAuthFlowError('oauth_email_unverified');
      }
      throw error;
    }

    if (!user) {
      throw new OAuthFlowError('oauth_no_account');
    }

    try {
      return await this.authService.signInWithOAuth(
        user.id,
        state.tenantSlug ?? undefined,
        meta,
      );
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw new OAuthFlowError('oauth_no_workspace');
      }
      throw error;
    }
  }
}
