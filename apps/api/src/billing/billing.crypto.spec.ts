import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyStripeSignature } from './providers/signature.util.js';

function sign(secret: string, payload: string): string {
  return createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

describe('verifyStripeSignature', () => {
  const secret = 'whsec_test_secret';
  const body = '{"id":"evt_123","type":"checkout.session.completed"}';
  const timestamp = 1_700_000_000;
  const signature = sign(secret, `${timestamp}.${body}`);
  const header = `t=${timestamp},v1=${signature}`;

  it('accepts a valid signature', () => {
    expect(
      verifyStripeSignature({
        rawBody: body,
        header,
        secret,
        nowSeconds: timestamp,
      }),
    ).toBe(true);
  });

  it('rejects a tampered body', () => {
    expect(
      verifyStripeSignature({
        rawBody: `${body} `,
        header,
        secret,
        nowSeconds: timestamp,
      }),
    ).toBe(false);
  });

  it('rejects a stale timestamp', () => {
    expect(
      verifyStripeSignature({
        rawBody: body,
        header,
        secret,
        nowSeconds: timestamp + 301,
      }),
    ).toBe(false);
  });

  it('accepts any matching v1 signature during secret rotation', () => {
    expect(
      verifyStripeSignature({
        rawBody: body,
        header: `t=${timestamp},v1=${'0'.repeat(64)},v1=${signature}`,
        secret,
        nowSeconds: timestamp,
      }),
    ).toBe(true);
  });

  it('rejects a malformed header', () => {
    expect(
      verifyStripeSignature({
        rawBody: body,
        header: 'v1=abc',
        secret,
        nowSeconds: timestamp,
      }),
    ).toBe(false);
  });
});

