import {
  encodeOAuthState,
  parseOAuthState,
  sanitizeRedirectPath,
} from './cookies.util.js';

describe('OAuth state cookies', () => {
  it('round-trips a valid state payload', () => {
    const payload = {
      state: 'nonce-123',
      provider: 'google' as const,
      tenantSlug: 'velora',
      redirectPath: '/leads',
    };

    expect(parseOAuthState(encodeOAuthState(payload))).toEqual(payload);
  });

  it('rejects invalid, tampered, or open-redirect payloads', () => {
    expect(parseOAuthState(null)).toBeNull();
    expect(parseOAuthState('not-base64')).toBeNull();

    const payload = {
      state: 'nonce-123',
      provider: 'microsoft' as const,
      tenantSlug: null,
      redirectPath: '//evil.example.com',
    };
    expect(parseOAuthState(encodeOAuthState(payload))).toBeNull();
  });

  it('sanitizes redirect paths', () => {
    expect(sanitizeRedirectPath('/leads/123')).toBe('/leads/123');
    expect(sanitizeRedirectPath('//evil.example.com')).toBe('/');
    expect(sanitizeRedirectPath('https://evil.example.com')).toBe('/');
    expect(sanitizeRedirectPath(undefined)).toBe('/');
  });
});
