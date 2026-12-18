import {
  buildOAuthAuthorizationUrl,
  getGoogleConfig,
  getMicrosoftConfig,
  getWebAppUrl,
} from './oauth.config.js';

const ENV_KEYS = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REDIRECT_URI',
  'MICROSOFT_CLIENT_ID',
  'MICROSOFT_CLIENT_SECRET',
  'MICROSOFT_TENANT_ID',
  'MICROSOFT_REDIRECT_URI',
  'API_PUBLIC_URL',
  'WEB_APP_URL',
  'CORS_ORIGIN',
] as const;

describe('OAuth provider configuration', () => {
  const original = new Map<string, string | undefined>();

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      original.set(key, process.env[key]);
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      const value = original.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('keeps providers disabled without credentials', () => {
    expect(getGoogleConfig().enabled).toBe(false);
    expect(getMicrosoftConfig().enabled).toBe(false);
  });

  it('builds a Google authorization URL with credentials and state', () => {
    process.env.GOOGLE_CLIENT_ID = 'google-client';
    process.env.GOOGLE_CLIENT_SECRET = 'google-secret';
    process.env.GOOGLE_REDIRECT_URI = 'http://localhost:4000/callback';

    const url = new URL(buildOAuthAuthorizationUrl('google', 'state-1'));

    expect(url.origin).toBe('https://accounts.google.com');
    expect(url.searchParams.get('client_id')).toBe('google-client');
    expect(url.searchParams.get('state')).toBe('state-1');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'http://localhost:4000/callback',
    );
    expect(url.searchParams.get('scope')).toContain('email');
  });

  it('builds a Microsoft authorization URL for the configured tenant', () => {
    process.env.MICROSOFT_CLIENT_ID = 'microsoft-client';
    process.env.MICROSOFT_CLIENT_SECRET = 'microsoft-secret';
    process.env.MICROSOFT_TENANT_ID = 'contoso.onmicrosoft.com';

    const url = new URL(buildOAuthAuthorizationUrl('microsoft', 'state-2'));

    expect(url.origin).toBe('https://login.microsoftonline.com');
    expect(url.pathname).toContain('contoso.onmicrosoft.com');
    expect(url.searchParams.get('client_id')).toBe('microsoft-client');
    expect(url.searchParams.get('state')).toBe('state-2');
    expect(url.searchParams.get('scope')).toContain('User.Read');
  });
});

describe('getWebAppUrl', () => {
  const original = new Map<string, string | undefined>();

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      original.set(key, process.env[key]);
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      const value = original.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('falls back to localhost when no URL is configured', () => {
    expect(getWebAppUrl()).toBe('http://localhost:3000');
  });

  it('uses a single CORS_ORIGIN value', () => {
    process.env.CORS_ORIGIN = 'https://app.velora.io';
    expect(getWebAppUrl()).toBe('https://app.velora.io');
  });

  it('takes the first trimmed non-empty entry from a comma-separated CORS_ORIGIN', () => {
    process.env.CORS_ORIGIN = ' ,  https://app.velora.io , https://admin.velora.io ';
    expect(getWebAppUrl()).toBe('https://app.velora.io');
  });

  it('prefers WEB_APP_URL over CORS_ORIGIN', () => {
    process.env.WEB_APP_URL = 'https://portal.velora.io';
    process.env.CORS_ORIGIN = 'https://app.velora.io,https://admin.velora.io';
    expect(getWebAppUrl()).toBe('https://portal.velora.io');
  });

  it('strips trailing slashes', () => {
    process.env.WEB_APP_URL = 'https://portal.velora.io///';
    expect(getWebAppUrl()).toBe('https://portal.velora.io');

    delete process.env.WEB_APP_URL;
    process.env.CORS_ORIGIN = 'https://app.velora.io/';
    expect(getWebAppUrl()).toBe('https://app.velora.io');
  });
});
