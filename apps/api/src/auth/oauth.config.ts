import type { OAuthProviderKey } from './cookies.util.js';

export interface GoogleOAuthConfig {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface MicrosoftOAuthConfig {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  tenantId: string;
  redirectUri: string;
}

function apiPublicUrl(): string {
  return (
    process.env.API_PUBLIC_URL?.trim() ||
    `http://localhost:${process.env.PORT ?? 4000}`
  ).replace(/\/$/, '');
}

export function getWebAppUrl(): string {
  const explicit = process.env.WEB_APP_URL?.trim();
  const corsOrigin = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .find(Boolean);
  return (explicit || corsOrigin || 'http://localhost:3000').replace(
    /\/+$/,
    '',
  );
}

export function getGoogleConfig(): GoogleOAuthConfig {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    `${apiPublicUrl()}/api/auth/oauth/google/callback`;

  return {
    enabled: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    redirectUri,
  };
}

export function getMicrosoftConfig(): MicrosoftOAuthConfig {
  const clientId = process.env.MICROSOFT_CLIENT_ID?.trim() ?? '';
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET?.trim() ?? '';
  const tenantId = process.env.MICROSOFT_TENANT_ID?.trim() || 'common';
  const redirectUri =
    process.env.MICROSOFT_REDIRECT_URI?.trim() ||
    `${apiPublicUrl()}/api/auth/oauth/microsoft/callback`;

  return {
    enabled: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    tenantId,
    redirectUri,
  };
}

export function isOAuthProviderEnabled(provider: OAuthProviderKey): boolean {
  return provider === 'google'
    ? getGoogleConfig().enabled
    : getMicrosoftConfig().enabled;
}

export function buildOAuthAuthorizationUrl(
  provider: OAuthProviderKey,
  state: string,
  codeChallenge?: string,
): string {
  if (provider === 'google') {
    const config = getGoogleConfig();
    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
      access_type: 'online',
      ...(codeChallenge
        ? { code_challenge: codeChallenge, code_challenge_method: 'S256' }
        : {}),
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  const config = getMicrosoftConfig();
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    response_mode: 'query',
    scope: 'openid profile email User.Read',
    state,
    prompt: 'select_account',
    ...(codeChallenge
      ? { code_challenge: codeChallenge, code_challenge_method: 'S256' }
      : {}),
  });
  return `https://login.microsoftonline.com/${encodeURIComponent(config.tenantId)}/oauth2/v2.0/authorize?${params.toString()}`;
}
