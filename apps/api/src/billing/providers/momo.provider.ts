import { BadGatewayException, Logger } from '@nestjs/common';
import { getBillingWebUrls, getMomoConfig } from '../billing.config.js';
import {
  buildMomoCreateSignature,
  buildMomoIpnSignature,
} from './momo.signature.js';
import { safeEqualHex } from './signature.util.js';

const momoLogger = new Logger('MomoProvider');

export interface MomoCreateInput {
  paymentId: string;
  tenantId: string;
  amount: number;
  orderInfo: string;
}

export interface MomoCreateResult {
  orderId: string;
  requestId: string;
  resultCode: number;
  message: string;
  payUrl: string | null;
  qrCodeUrl: string | null;
  deeplink: string | null;
}

interface MomoApiPayload {
  orderId?: string;
  requestId?: string;
  resultCode?: number;
  message?: string;
  payUrl?: string;
  qrCodeUrl?: string;
  deeplink?: string;
}

export function encodeMomoExtraData(tenantId: string): string {
  return Buffer.from(JSON.stringify({ tenantId }), 'utf8').toString('base64');
}

export function decodeMomoExtraData(
  extraData: string | undefined,
): string | null {
  if (!extraData) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(extraData, 'base64').toString('utf8'),
    ) as { tenantId?: unknown };
    return typeof parsed.tenantId === 'string' && parsed.tenantId
      ? parsed.tenantId
      : null;
  } catch {
    return null;
  }
}

export async function createMomoPayment(
  input: MomoCreateInput,
): Promise<MomoCreateResult> {
  const config = getMomoConfig();
  const urls = getBillingWebUrls();
  const ipnUrl = `${urls.apiPublic}/api/billing/webhooks/momo`;
  const redirectUrl = `${urls.webApp}/organization?tab=billing&checkout=momo-return`;
  const requestType = 'captureWallet';
  const extraData = encodeMomoExtraData(input.tenantId);
  const requestId = `${input.paymentId}-${Date.now().toString(36)}`;
  const orderId = input.paymentId;

  const signature = buildMomoCreateSignature({
    accessKey: config.accessKey,
    amount: input.amount,
    extraData,
    ipnUrl,
    orderId,
    orderInfo: input.orderInfo,
    partnerCode: config.partnerCode,
    redirectUrl,
    requestId,
    requestType,
    secretKey: config.secretKey,
  });

  const response = await fetch(`${config.endpoint}/v2/gateway/api/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      partnerCode: config.partnerCode,
      partnerName: 'Velora CRM',
      storeId: config.partnerCode,
      requestId,
      amount: input.amount,
      orderId,
      orderInfo: input.orderInfo,
      redirectUrl,
      ipnUrl,
      lang: 'vi',
      requestType,
      autoCapture: true,
      extraData,
      signature,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const payload = (await response.json().catch(() => null)) as
    | MomoApiPayload
    | null;

  if (!response.ok || !payload) {
    throw new BadGatewayException('MoMo rejected this payment request.');
  }

  const resultCode = payload.resultCode ?? -1;
  if (resultCode !== 0) {
    momoLogger.warn(
      `MoMo payment create failed (code=${resultCode}): ${payload.message ?? 'unknown'}`,
    );
    throw new BadGatewayException('MoMo rejected this payment request.');
  }

  return {
    orderId: payload.orderId ?? orderId,
    requestId: payload.requestId ?? requestId,
    resultCode,
    message: payload.message ?? '',
    payUrl: payload.payUrl ?? null,
    qrCodeUrl: payload.qrCodeUrl ?? null,
    deeplink: payload.deeplink ?? null,
  };
}

export interface MomoIpnPayload extends MomoApiPayload {
  partnerCode?: string;
  orderType?: string;
  payType?: string;
  amount?: number;
  responseTime?: number;
  transId?: number;
  extraData?: string;
  orderInfo?: string;
  signature?: string;
  resultCode?: number;
}

export function verifyMomoIpn(payload: MomoIpnPayload): boolean {
  const config = getMomoConfig();
  if (
    !config.enabled ||
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    typeof payload.signature !== 'string' ||
    !payload.signature
  ) {
    return false;
  }
  if (payload.partnerCode !== config.partnerCode) {
    return false;
  }

  const expected = buildMomoIpnSignature({
    accessKey: config.accessKey,
    amount: payload.amount ?? '',
    extraData: payload.extraData ?? '',
    message: payload.message ?? '',
    orderId: payload.orderId ?? '',
    orderInfo: payload.orderInfo ?? '',
    orderType: payload.orderType ?? '',
    partnerCode: payload.partnerCode ?? '',
    payType: payload.payType ?? '',
    requestId: payload.requestId ?? '',
    responseTime: payload.responseTime ?? '',
    resultCode: payload.resultCode ?? '',
    transId: payload.transId ?? '',
    secretKey: config.secretKey,
  });

  return safeEqualHex(payload.signature, expected);
}
