import type { Response } from 'express';
import {
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_TTL_MS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
} from './auth.constants.js';

type HeaderValue = string | string[] | undefined;

export type OAuthProviderKey = 'google' | 'microsoft';

export interface OAuthStatePayload {
  state: string;
  provider: OAuthProviderKey;
  tenantSlug: string | null;
  redirectPath: string;
  codeVerifier?: string;
}

export function readCookieValue(
  headers: { cookie?: HeaderValue },
  name: string,
): string | null {
  const raw = headers.cookie;
  const cookie = Array.isArray(raw) ? raw[0] : raw;
  if (!cookie) return null;

  for (const part of cookie.split(';')) {
    const [rawName, ...rawValue] = part.trim().split('=');
    if (rawName === name) {
      const value = rawValue.join('=');
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

function sameSite(): 'lax' | 'strict' | 'none' {
  const value = process.env.SESSION_COOKIE_SAMESITE?.trim().toLowerCase();
  return value === 'strict' || value === 'none' ? value : 'lax';
}

function isSecureCookie(): boolean {
  return process.env.NODE_ENV === 'production' || sameSite() === 'none';
}

export function setSessionCookie(response: Response, token: string): void {
  response.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: sameSite(),
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: sameSite(),
    path: '/',
  });
}

export function encodeOAuthState(payload: OAuthStatePayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function parseOAuthState(raw: string | null): OAuthStatePayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as Partial<OAuthStatePayload>;

    if (
      typeof parsed.state !== 'string' ||
      !parsed.state ||
      (parsed.provider !== 'google' && parsed.provider !== 'microsoft') ||
      (parsed.tenantSlug !== null && typeof parsed.tenantSlug !== 'string') ||
      typeof parsed.redirectPath !== 'string' ||
      !parsed.redirectPath.startsWith('/') ||
      parsed.redirectPath.startsWith('//')
    ) {
      return null;
    }

    return {
      state: parsed.state,
      provider: parsed.provider,
      tenantSlug: parsed.tenantSlug ?? null,
      redirectPath: parsed.redirectPath.slice(0, 500),
      ...(typeof parsed.codeVerifier === 'string' && parsed.codeVerifier
        ? { codeVerifier: parsed.codeVerifier }
        : {}),
    };
  } catch {
    return null;
  }
}

export function setOAuthStateCookie(
  response: Response,
  payload: OAuthStatePayload,
): void {
  response.cookie(OAUTH_STATE_COOKIE_NAME, encodeOAuthState(payload), {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: 'lax',
    maxAge: OAUTH_STATE_TTL_MS,
    path: '/api/auth/oauth',
  });
}

export function clearOAuthStateCookie(response: Response): void {
  response.clearCookie(OAUTH_STATE_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: 'lax',
    path: '/api/auth/oauth',
  });
}

export function sanitizeRedirectPath(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const value = raw.trim();
  if (!value.startsWith('/') || value.startsWith('//')) return '/';
  return value.slice(0, 500);
}
