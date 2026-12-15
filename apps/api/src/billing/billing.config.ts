import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import type { PriceCurrency } from './billing.constants.js';

function readEnv(name: string): string {
  return process.env[name]?.trim() ?? '';
}

export const MAX_OPEN_BANK_PAYMENTS = 3;
export const STRIPE_PAST_DUE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export function getBillingReviewerEmails(): Set<string> {
  const raw = readEnv('BILLING_ADMIN_EMAILS');
  if (!raw) return new Set();
  return new Set(
    raw
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isBillingReviewer(email: string | null | undefined): boolean {
  if (!email) return false;
  if (isPlatformAdmin(email)) return true;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getBillingReviewerEmails().has(normalized);
}

export interface BillingWebUrls {
  webApp: string;
  apiPublic: string;
}

export function getBillingWebUrls(): BillingWebUrls {
  return {
    webApp: (readEnv('WEB_APP_URL') || 'http://localhost:3000').replace(
      /\/+$/,
      '',
    ),
    apiPublic: (readEnv('API_PUBLIC_URL') || 'http://localhost:4000').replace(
      /\/+$/,
      '',
    ),
  };
}

export interface StripeConfig {
  enabled: boolean;
  webhookEnabled: boolean;
  secretKey: string;
  webhookSecret: string;
  currency: PriceCurrency;
}

export function getStripeConfig(): StripeConfig {
  const secretKey = readEnv('BILLING_STRIPE_SECRET_KEY');
  const webhookSecret = readEnv('BILLING_STRIPE_WEBHOOK_SECRET');
  const requested = readEnv('BILLING_STRIPE_CURRENCY').toLowerCase();
  const currency: PriceCurrency = requested === 'vnd' ? 'VND' : 'USD';
  // Card payments are only offered when the webhook can confirm them.
  const enabled = Boolean(secretKey && webhookSecret);
  return {
    enabled,
    webhookEnabled: enabled,
    secretKey,
    webhookSecret,
    currency,
  };
}

export interface MomoConfig {
  enabled: boolean;
  partnerCode: string;
  accessKey: string;
  secretKey: string;
  endpoint: string;
}

export function getMomoConfig(): MomoConfig {
  const partnerCode = readEnv('BILLING_MOMO_PARTNER_CODE');
  const accessKey = readEnv('BILLING_MOMO_ACCESS_KEY');
  const secretKey = readEnv('BILLING_MOMO_SECRET_KEY');
  const endpoint =
    readEnv('BILLING_MOMO_API_URL') || 'https://test-payment.momo.vn';
  return {
    enabled: Boolean(partnerCode && accessKey && secretKey),
    partnerCode,
    accessKey,
    secretKey,
    endpoint: endpoint.replace(/\/+$/, ''),
  };
}

export interface BankConfig {
  enabled: boolean;
  bin: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export function getBankConfig(): BankConfig {
  const bin = readEnv('BILLING_BANK_BIN');
  const accountNumber = readEnv('BILLING_BANK_ACCOUNT_NUMBER');
  return {
    enabled: Boolean(bin && accountNumber),
    bin,
    bankName: readEnv('BILLING_BANK_NAME'),
    accountNumber,
    accountName: readEnv('BILLING_BANK_ACCOUNT_NAME'),
  };
}

export interface PublicProviderStatus {
  stripe: { enabled: boolean; currency: PriceCurrency };
  momo: { enabled: boolean; currency: PriceCurrency };
  bank: {
    enabled: boolean;
    currency: PriceCurrency;
    bankName: string | null;
    accountName: string | null;
    accountNumber: string | null;
    bin: string | null;
  };
}

export function describeProviders(): PublicProviderStatus {
  const stripe = getStripeConfig();
  const momo = getMomoConfig();
  const bank = getBankConfig();
  return {
    stripe: { enabled: stripe.enabled, currency: stripe.currency },
    momo: { enabled: momo.enabled, currency: 'VND' },
    bank: {
      enabled: bank.enabled,
      currency: 'VND',
      bankName: bank.enabled ? bank.bankName || null : null,
      accountName: bank.enabled ? bank.accountName || null : null,
      accountNumber: bank.enabled ? bank.accountNumber || null : null,
      bin: bank.enabled ? bank.bin || null : null,
    },
  };
}
