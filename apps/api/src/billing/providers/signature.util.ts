import { createHmac, timingSafeEqual } from 'node:crypto';

export function hmacSha256Hex(secret: string, payload: string): string {
  return createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

export function safeEqualHex(left: string, right: string): boolean {
  const a = Buffer.from(left, 'utf8');
  const b = Buffer.from(right, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function safeEqualText(left: string, right: string): boolean {
  const a = Buffer.from(left, 'utf8');
  const b = Buffer.from(right, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export interface StripeSignatureCheck {
  rawBody: string;
  header: string | undefined;
  secret: string;
  toleranceSeconds?: number;
  nowSeconds?: number;
}

/**
 * Verifies a Stripe `Stripe-Signature` header without the SDK:
 * v1 = HMAC-SHA256(secret, "<timestamp>.<raw body>").
 */
export function verifyStripeSignature({
  rawBody,
  header,
  secret,
  toleranceSeconds = 300,
  nowSeconds,
}: StripeSignatureCheck): boolean {
  if (!header || !secret) return false;

  let timestamp = '';
  const signatures: string[] = [];

  for (const part of header.split(',')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (key === 't') timestamp = value;
    if (key === 'v1' && value) signatures.push(value);
  }

  if (!timestamp || signatures.length === 0) return false;

  const sentAt = Number(timestamp);
  if (!Number.isFinite(sentAt)) return false;

  const now = nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - sentAt) > toleranceSeconds) return false;

  const expected = hmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  return signatures.some((signature) => safeEqualHex(signature, expected));
}
