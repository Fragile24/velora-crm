import { randomBytes } from 'node:crypto';
import type {
  BillingInterval,
  BillingProvider,
  TenantPlan,
} from '../generated/prisma/client.js';

export const ALL_PLANS = ['FREE', 'PRO', 'ENTERPRISE'] as const;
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

export const PLAN_FEATURES = [
  'campaigns',
  'bulkActions',
  'massEmail',
  'dataExport',
  'customDashboards',
  'dashboardRoleVisibility',
  'customRoles',
  'auditLogs',
] as const;

export type PlanFeature = (typeof PLAN_FEATURES)[number];

export interface PlanLimits {
  maxMembers: number | null;
  maxRecords: number | null;
  maxStorageBytes: number | null;
  maxCustomDashboards: number | null;
}

export type PlanFeatureMap = Record<PlanFeature, boolean>;

export interface PlanDefinition {
  id: TenantPlan;
  name: string;
  summary: string;
  recommended: boolean;
  features: readonly string[];
  limits: PlanLimits;
  entitlements: PlanFeatureMap;
  prices: Record<PriceCurrency, Record<BillingInterval, number>>;
}

export const PLAN_FEATURE_LABELS: Record<PlanFeature, string> = {
  campaigns: 'Campaigns',
  bulkActions: 'Bulk actions',
  massEmail: 'Mass email',
  dataExport: 'CSV and JSON export',
  customDashboards: 'Custom analytics dashboards',
  dashboardRoleVisibility: 'Role-scoped dashboard visibility',
  customRoles: 'Custom roles and permissions',
  auditLogs: 'Organization audit log',
};

const MB = 1024 * 1024;
const GB = 1024 * MB;

/**
 * Prices use minor units for the charged currency: USD is expressed in cents,
 * VND has no minor unit. Card payments use USD, local methods use VND.
 * Yearly plans include 2 months free (~17% savings).
 */
export const PLAN_CATALOG: Record<TenantPlan, PlanDefinition> = {
  FREE: {
    id: 'FREE',
    name: 'Starter',
    summary: 'Core CRM for solo founders and small teams getting started.',
    recommended: false,
    features: [
      'Up to 3 team members',
      'Up to 500 CRM records (leads, contacts, accounts, deals)',
      '25 MB document storage',
      'Tasks, calls, meetings, notes, and record timeline',
      'Built-in analytics dashboards',
    ],
    limits: {
      maxMembers: 3,
      maxRecords: 500,
      maxStorageBytes: 25 * MB,
      maxCustomDashboards: 0,
    },
    entitlements: {
      campaigns: false,
      bulkActions: false,
      massEmail: false,
      dataExport: false,
      customDashboards: false,
      dashboardRoleVisibility: false,
      customRoles: false,
      auditLogs: false,
    },
    prices: {
      USD: { MONTHLY: 0, YEARLY: 0 },
      VND: { MONTHLY: 0, YEARLY: 0 },
    },
  },
  PRO: {
    id: 'PRO',
    name: 'Growth',
    summary: 'Flat-rate CRM for active sales teams running daily pipelines.',
    recommended: true,
    features: [
      'Up to 15 team members included (no per-seat fees)',
      'Up to 25,000 CRM records and 1 GB document storage',
      'Campaigns and lead attribution',
      'Bulk updates, mass email, and CSV/JSON exports',
      'Up to 5 custom analytics dashboards',
    ],
    limits: {
      maxMembers: 15,
      maxRecords: 25_000,
      maxStorageBytes: 1 * GB,
      maxCustomDashboards: 5,
    },
    entitlements: {
      campaigns: true,
      bulkActions: true,
      massEmail: true,
      dataExport: true,
      customDashboards: true,
      dashboardRoleVisibility: false,
      customRoles: false,
      auditLogs: false,
    },
    prices: {
      USD: { MONTHLY: 2900, YEARLY: 29_000 },
      VND: { MONTHLY: 690_000, YEARLY: 6_900_000 },
    },
  },
  ENTERPRISE: {
    id: 'ENTERPRISE',
    name: 'Scale',
    summary: 'Unlimited scale with custom permissions and audit controls.',
    recommended: false,
    features: [
      'Unlimited team members and CRM records',
      '25 GB document storage',
      'Unlimited custom dashboards with role visibility',
      'Custom roles and granular permission sets',
      'Full organization audit log and priority support',
    ],
    limits: {
      maxMembers: null,
      maxRecords: null,
      maxStorageBytes: 25 * GB,
      maxCustomDashboards: null,
    },
    entitlements: {
      campaigns: true,
      bulkActions: true,
      massEmail: true,
      dataExport: true,
      customDashboards: true,
      dashboardRoleVisibility: true,
      customRoles: true,
      auditLogs: true,
    },
    prices: {
      USD: { MONTHLY: 9900, YEARLY: 99_000 },
      VND: { MONTHLY: 2_490_000, YEARLY: 24_900_000 },
    },
  },
};

export const BILLING_PLANS: Record<PaidPlan, PlanDefinition> = {
  PRO: PLAN_CATALOG.PRO,
  ENTERPRISE: PLAN_CATALOG.ENTERPRISE,
};

export const PLAN_ORDER: readonly TenantPlan[] = ['FREE', 'PRO', 'ENTERPRISE'];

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

export function getPlanDefinition(plan: TenantPlan): PlanDefinition {
  return PLAN_CATALOG[plan] ?? PLAN_CATALOG.FREE;
}

export function getPlanPrice(
  plan: PaidPlan,
  interval: BillingInterval,
  currency: PriceCurrency,
): number {
  return PLAN_CATALOG[plan].prices[currency][interval];
}

export function getPlanLabel(plan: TenantPlan): string {
  return getPlanDefinition(plan).name;
}

export function hasPlanFeature(
  plan: TenantPlan,
  feature: PlanFeature,
): boolean {
  return getPlanDefinition(plan).entitlements[feature];
}

export function getMinimumPlanForFeature(feature: PlanFeature): TenantPlan {
  for (const planId of PLAN_ORDER) {
    if (PLAN_CATALOG[planId].entitlements[feature]) {
      return planId;
    }
  }
  return 'ENTERPRISE';
}

export function getNextUpgradePlan(plan: TenantPlan): PaidPlan | null {
  if (plan === 'FREE') return 'PRO';
  if (plan === 'PRO') return 'ENTERPRISE';
  return null;
}

function daysInUtcMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

export function addMonths(from: Date, months: number): Date {
  const next = new Date(from.getTime());
  const day = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + months);
  next.setUTCDate(
    Math.min(day, daysInUtcMonth(next.getUTCFullYear(), next.getUTCMonth())),
  );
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
