import { hmacSha256Hex } from './signature.util.js';

export interface MomoCreateSignatureInput {
  accessKey: string;
  amount: number;
  extraData: string;
  ipnUrl: string;
  orderId: string;
  orderInfo: string;
  partnerCode: string;
  redirectUrl: string;
  requestId: string;
  requestType: string;
  secretKey: string;
}

/**
 * Canonical string required by MoMo's `create` API. Field order matters and is
 * fixed by their documentation.
 */
export function buildMomoCreateSignature(input: MomoCreateSignatureInput): string {
  const raw = [
    `accessKey=${input.accessKey}`,
    `amount=${input.amount}`,
    `extraData=${input.extraData}`,
    `ipnUrl=${input.ipnUrl}`,
    `orderId=${input.orderId}`,
    `orderInfo=${input.orderInfo}`,
    `partnerCode=${input.partnerCode}`,
    `redirectUrl=${input.redirectUrl}`,
    `requestId=${input.requestId}`,
    `requestType=${input.requestType}`,
  ].join('&');
  return hmacSha256Hex(input.secretKey, raw);
}

export interface MomoIpnSignatureInput {
  accessKey: string;
  amount: number | string;
  extraData: string;
  message: string;
  orderId: string;
  orderInfo: string;
  orderType: string;
  partnerCode: string;
  payType: string;
  requestId: string;
  responseTime: number | string;
  resultCode: number | string;
  transId: number | string;
  secretKey: string;
}

/** Canonical string required by MoMo's IPN callback. */
export function buildMomoIpnSignature(input: MomoIpnSignatureInput): string {
  const raw = [
    `accessKey=${input.accessKey}`,
    `amount=${input.amount}`,
    `extraData=${input.extraData}`,
    `message=${input.message}`,
    `orderId=${input.orderId}`,
    `orderInfo=${input.orderInfo}`,
    `orderType=${input.orderType}`,
    `partnerCode=${input.partnerCode}`,
    `payType=${input.payType}`,
    `requestId=${input.requestId}`,
    `responseTime=${input.responseTime}`,
    `resultCode=${input.resultCode}`,
    `transId=${input.transId}`,
  ].join('&');
  return hmacSha256Hex(input.secretKey, raw);
}
