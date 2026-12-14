import type {
  BillingInterval,
  BillingPayment,
  BillingPaymentStatus,
  BillingProvider,
  BillingSubscription,
  BillingSubscriptionStatus,
  TenantPlan,
} from '../../generated/prisma/client.js';
import type { PublicProviderStatus } from '../billing.config.js';
import type {
  PlanFeatureMap,
  PlanLimits,
  PriceCurrency,
} from '../billing.constants.js';

export interface BillingCheckoutDto {
  plan: TenantPlan;
  interval: BillingInterval;
  provider: BillingProvider;
}

export interface BillingPaymentDto {
  id: string;
  reference: string;
  provider: BillingProvider;
  status: BillingPaymentStatus;
  plan: TenantPlan;
  interval: BillingInterval;
  amount: number;
  currency: string;
  description: string | null;
  checkoutUrl: string | null;
  paidAt: Date | null;
  periodEnd: Date | null;
  createdAt: Date;
}

export interface BillingSubscriptionDto {
  plan: TenantPlan;
  status: BillingSubscriptionStatus;
  provider: BillingProvider | null;
  interval: BillingInterval | null;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  hasCardSubscription: boolean;
}

export interface BillingPlanDto {
  id: TenantPlan;
  name: string;
  summary: string;
  recommended: boolean;
  features: readonly string[];
  limits: PlanLimits;
  entitlements: PlanFeatureMap;
  prices: Record<PriceCurrency, Record<BillingInterval, number>>;
}

export interface WorkspaceUsageDto {
  members: number;
  activeMembers: number;
  pendingInvitations: number;
  records: number;
  storageBytes: number;
  customDashboards: number;
}

export interface WorkspaceEntitlementsDto {
  plan: TenantPlan;
  planName: string;
  limits: PlanLimits;
  entitlements: PlanFeatureMap;
  usage: WorkspaceUsageDto;
}

export interface BillingOverviewDto {
  plan: TenantPlan;
  planName: string;
  subscription: BillingSubscriptionDto | null;
  usage: WorkspaceUsageDto;
  plans: BillingPlanDto[];
  providers: PublicProviderStatus;
  payments: BillingPaymentDto[];
  canReviewBankTransfers: boolean;
}

export interface BillingCheckoutResponseDto {
  payment: BillingPaymentDto;
  checkoutUrl: string | null;
  bank: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    bin: string;
    memo: string;
    qrUrl: string;
    amount: number;
    currency: string;
  } | null;
}

export function toBillingPaymentDto(
  payment: BillingPayment,
): BillingPaymentDto {
  return {
    id: payment.id,
    reference: payment.reference,
    provider: payment.provider,
    status: payment.status,
    plan: payment.plan,
    interval: payment.interval,
    amount: payment.amount,
    currency: payment.currency,
    description: payment.description,
    checkoutUrl: payment.checkoutUrl,
    paidAt: payment.paidAt,
    periodEnd: payment.periodEnd,
    createdAt: payment.createdAt,
  };
}

export function toBillingSubscriptionDto(
  subscription: BillingSubscription,
): BillingSubscriptionDto {
  return {
    plan: subscription.plan,
    status: subscription.status,
    provider: subscription.provider,
    interval: subscription.interval,
    currentPeriodStart: subscription.currentPeriodStart,
    currentPeriodEnd: subscription.currentPeriodEnd,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    hasCardSubscription: Boolean(subscription.stripeSubscriptionId),
  };
}
