import { createHash, randomBytes } from 'node:crypto';
import { SESSION_COOKIE_NAME, SESSION_TOKEN_HEADER } from './auth.constants.js';
import { readCookieValue } from './cookies.util.js';

type HeaderValue = string | string[] | undefined;

export function createSessionToken(): string {
  return randomBytes(32).toString('hex');
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function readSessionToken(headers: {
  cookie?: HeaderValue;
  [SESSION_TOKEN_HEADER]?: HeaderValue;
}): string | null {
  const rawHeader = headers[SESSION_TOKEN_HEADER];
  const header = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (header?.trim()) return header.trim();

  const token = readCookieValue(headers, SESSION_COOKIE_NAME);
  return token?.trim() || null;
}

export function describeDevice(
  userAgent: string | null | undefined,
): string | null {
  if (!userAgent) return null;

  const browser = /Edg\//i.test(userAgent)
    ? 'Edge'
    : /OPR\//i.test(userAgent)
      ? 'Opera'
      : /Firefox\//i.test(userAgent)
        ? 'Firefox'
        : /Chrome\//i.test(userAgent)
          ? 'Chrome'
          : /Safari\//i.test(userAgent)
            ? 'Safari'
            : null;

  const os = /Windows/i.test(userAgent)
    ? 'Windows'
    : /Android/i.test(userAgent)
      ? 'Android'
      : /iPhone|iPad|iPod/i.test(userAgent)
        ? 'iOS'
        : /Mac OS X/i.test(userAgent)
          ? 'macOS'
          : /Linux/i.test(userAgent)
            ? 'Linux'
            : null;

  if (browser && os) return `${browser} on ${os}`;
  return browser ?? os ?? null;
}

export function getClientIp(
  _headers: {
    'x-forwarded-for'?: HeaderValue;
    [key: string]: HeaderValue;
  },
  fallback?: string,
): string | null {
  // Rely on Express's trust-proxy-aware request.ip so clients cannot spoof
  // X-Forwarded-For directly. Normalize IPv4-mapped IPv6 addresses for display.
  const raw = fallback?.trim();
  if (!raw) return null;
  const normalized = raw.startsWith('::ffff:') ? raw.slice(7) : raw;
  return normalized ? normalized.slice(0, 64) : null;
}
