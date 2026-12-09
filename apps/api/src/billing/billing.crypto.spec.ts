import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  buildMomoCreateSignature,
  buildMomoIpnSignature,
} from './providers/momo.signature.js';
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

describe('MoMo signatures', () => {
  const secretKey = 'momo_secret';

  it('uses the documented canonical order for create', () => {
    const input = {
      accessKey: 'access',
      amount: 299_000,
      extraData: 'eyJ0ZW5hbnRJZCI6InQxIn0=',
      ipnUrl: 'https://api.example.com/api/billing/webhooks/momo',
      orderId: 'pay_1',
      orderInfo: 'Velora CRM Pro',
      partnerCode: 'MOMO_TEST',
      redirectUrl: 'https://app.example.com/organization?tab=billing',
      requestId: 'req_1',
      requestType: 'captureWallet',
      secretKey,
    };
    const canonical = [
      'accessKey=access',
      'amount=299000',
      'extraData=eyJ0ZW5hbnRJZCI6InQxIn0=',
      'ipnUrl=https://api.example.com/api/billing/webhooks/momo',
      'orderId=pay_1',
      'orderInfo=Velora CRM Pro',
      'partnerCode=MOMO_TEST',
      'redirectUrl=https://app.example.com/organization?tab=billing',
      'requestId=req_1',
      'requestType=captureWallet',
    ].join('&');

    expect(buildMomoCreateSignature(input)).toBe(sign(secretKey, canonical));
  });

  it('uses the documented canonical order for IPN', () => {
    const input = {
      accessKey: 'access',
      amount: 299_000,
      extraData: 'eyJ0ZW5hbnRJZCI6InQxIn0=',
      message: 'Successful.',
      orderId: 'pay_1',
      orderInfo: 'Velora CRM Pro',
      orderType: 'momo_wallet',
      partnerCode: 'MOMO_TEST',
      payType: 'qr',
      requestId: 'req_1',
      responseTime: 1_700_000_000_000,
      resultCode: 0,
      transId: 9_999_999,
      secretKey,
    };
    const canonical = [
      'accessKey=access',
      'amount=299000',
      'extraData=eyJ0ZW5hbnRJZCI6InQxIn0=',
      'message=Successful.',
      'orderId=pay_1',
      'orderInfo=Velora CRM Pro',
      'orderType=momo_wallet',
      'partnerCode=MOMO_TEST',
      'payType=qr',
      'requestId=req_1',
      'responseTime=1700000000000',
      'resultCode=0',
      'transId=9999999',
    ].join('&');

    expect(buildMomoIpnSignature(input)).toBe(sign(secretKey, canonical));
  });
});
