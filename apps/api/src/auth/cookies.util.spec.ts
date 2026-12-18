import {
  encodeOAuthState,
  parseOAuthState,
  sanitizeRedirectPath,
} from './cookies.util.js';

describe('OAuth state cookies', () => {
  it('round-trips a valid signed state payload with an expiry', () => {
    const payload = {
      state: 'nonce-123',
      provider: 'google' as const,
      tenantSlug: 'velora',
      redirectPath: '/leads',
    };

    const parsed = parseOAuthState(encodeOAuthState(payload));
    expect(parsed).toMatchObject(payload);
    expect(typeof parsed?.exp).toBe('number');
    expect(parsed?.exp ?? 0).toBeGreaterThan(Date.now());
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

    const signed = encodeOAuthState({
      state: 'nonce-123',
      provider: 'google',
      tenantSlug: null,
      redirectPath: '/leads',
    });
    expect(parseOAuthState(`${signed}x`)).toBeNull();
    expect(
      parseOAuthState(
        Buffer.from(
          JSON.stringify({
            state: 'nonce-123',
            provider: 'google',
            tenantSlug: null,
            redirectPath: '/leads',
            exp: Date.now() + 60_000,
          }),
        ).toString('base64url'),
      ),
    ).toBeNull();
  });

  it('sanitizes redirect paths', () => {
    expect(sanitizeRedirectPath('/leads/123')).toBe('/leads/123');
    expect(sanitizeRedirectPath('//evil.example.com')).toBe('/');
    expect(sanitizeRedirectPath('https://evil.example.com')).toBe('/');
    expect(sanitizeRedirectPath('/leads\r\nSet-Cookie: x')).toBe('/');
    expect(sanitizeRedirectPath('/leads\\evil')).toBe('/');
    expect(sanitizeRedirectPath(undefined)).toBe('/');
  });
});
