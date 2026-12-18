import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import type { PriceCurrency } from './billing.constants.js';

function readEnv(name: string): string {
  return process.env[name]?.trim() ?? '';
}

export const MAX_OPEN_BANK_PAYMENTS = 3;
export const STRIPE_PAST_DUE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export interface BillingPeriodLike {
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
}

/**
 * Stripe moves current_period_end to the end of the new unpaid cycle when a
 * renewal fails, so measuring grace from current_period_end would grant a
 * whole extra month/year. Measure it from the start of the unpaid period.
 */
export function stripePastDueGraceDeadline(
  subscription: BillingPeriodLike,
): Date | null {
  const base =
    subscription.currentPeriodStart ?? subscription.currentPeriodEnd ?? null;
  return base ? new Date(base.getTime() + STRIPE_PAST_DUE_GRACE_MS) : null;
}

export function isStripePastDueExpired(
  subscription: BillingPeriodLike,
  now: Date = new Date(),
): boolean {
  const deadline = stripePastDueGraceDeadline(subscription);
  return Boolean(deadline && deadline.getTime() <= now.getTime());
}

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

export interface BankWebhookConfig {
  enabled: boolean;
  apiKey: string;
}

export function getBankWebhookConfig(): BankWebhookConfig {
  const apiKey = readEnv('BILLING_BANK_WEBHOOK_KEY');
  return {
    enabled: Boolean(getBankConfig().enabled && apiKey),
    apiKey,
  };
}

export interface PublicProviderStatus {
  stripe: { enabled: boolean; currency: PriceCurrency };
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
  const bank = getBankConfig();
  return {
    stripe: { enabled: stripe.enabled, currency: stripe.currency },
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
