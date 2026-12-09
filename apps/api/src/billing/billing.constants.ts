import { randomBytes } from 'node:crypto';
import type {
  BillingInterval,
  BillingProvider,
  TenantPlan,
} from '../generated/prisma/client.js';

export const PAID_PLANS = ['PRO', 'ENTERPRISE'] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];

export const BILLING_INTERVALS: readonly BillingInterval[] = [
  'MONTHLY',
  'YEARLY',
];

export const BILLING_PROVIDERS: readonly BillingProvider[] = [
  'STRIPE',
  'MOMO',
  'BANK',
];

export type PriceCurrency = 'USD' | 'VND';

export interface PlanDefinition {
  id: PaidPlan;
  name: string;
  summary: string;
  features: readonly string[];
  prices: Record<PriceCurrency, Record<BillingInterval, number>>;
}

/**
 * Prices use minor units for the charged currency: USD is expressed in cents,
 * VND has no minor unit. Card payments use USD, local methods use VND.
 */
export const BILLING_PLANS: Record<PaidPlan, PlanDefinition> = {
  PRO: {
    id: 'PRO',
    name: 'Pro',
    summary: 'For sales teams that work in the CRM every day.',
    features: [
      'Unlimited leads, contacts, accounts, and deals',
      'Bulk actions, exports, and analytics',
      'Invite your whole sales team',
    ],
    prices: {
      USD: { MONTHLY: 1200, YEARLY: 12000 },
      VND: { MONTHLY: 299_000, YEARLY: 2_990_000 },
    },
  },
  ENTERPRISE: {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    summary: 'For organizations that need granular control.',
    features: [
      'Everything in Pro',
      'Custom roles, permissions, and audit log',
      'Priority support for your team',
    ],
    prices: {
      USD: { MONTHLY: 3900, YEARLY: 39000 },
      VND: { MONTHLY: 999_000, YEARLY: 9_990_000 },
    },
  },
};

export const PLAN_ORDER: readonly PaidPlan[] = ['PRO', 'ENTERPRISE'];

export function isPaidPlan(value: unknown): value is PaidPlan {
  return value === 'PRO' || value === 'ENTERPRISE';
}

export function isBillingInterval(
  value: unknown,
): value is BillingInterval {
  return value === 'MONTHLY' || value === 'YEARLY';
}

export function isBillingProvider(
  value: unknown,
): value is BillingProvider {
  return value === 'STRIPE' || value === 'MOMO' || value === 'BANK';
}

export function getPlanPrice(
  plan: PaidPlan,
  interval: BillingInterval,
  currency: PriceCurrency,
): number {
  return BILLING_PLANS[plan].prices[currency][interval];
}

export function getPlanLabel(plan: TenantPlan): string {
  if (plan === 'PRO') return BILLING_PLANS.PRO.name;
  if (plan === 'ENTERPRISE') return BILLING_PLANS.ENTERPRISE.name;
  return 'Free';
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function addMonths(from: Date, months: number): Date {
  const next = new Date(from.getTime());
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  next.setDate(Math.min(day, daysInMonth(next.getFullYear(), next.getMonth())));
  return next;
}

export function addInterval(
  from: Date,
  interval: BillingInterval,
): Date {
  return interval === 'YEARLY' ? addMonths(from, 12) : addMonths(from, 1);
}

export function makePaymentReference(): string {
  return `VL${randomBytes(5).toString('hex').toUpperCase()}`;
}
