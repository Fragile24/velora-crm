export type BillingProviderId = "STRIPE" | "MOMO" | "BANK";
export type BillingInterval = "MONTHLY" | "YEARLY";
export type BillingPriceCurrency = "USD" | "VND";
export type BillingPlanId = "PRO" | "ENTERPRISE" | "FREE";

export type BillingPaymentStatus =
  | "PENDING"
  | "AWAITING_REVIEW"
  | "PAID"
  | "FAILED"
  | "EXPIRED"
  | "CANCELLED";

export type BillingSubscriptionStatus = "ACTIVE" | "PAST_DUE" | "CANCELED";

export interface BillingPlan {
  id: BillingPlanId;
  name: string;
  summary: string;
  features: string[];
  prices: Record<
    BillingPriceCurrency,
    Record<BillingInterval, number>
  >;
}

export interface BillingPayment {
  id: string;
  reference: string;
  provider: BillingProviderId;
  status: BillingPaymentStatus;
  plan: BillingPlanId;
  interval: BillingInterval;
  amount: number;
  currency: string;
  description: string | null;
  checkoutUrl: string | null;
  paidAt: string | null;
  periodEnd: string | null;
  createdAt: string;
}

export interface BillingSubscription {
  plan: BillingPlanId;
  status: BillingSubscriptionStatus;
  provider: BillingProviderId | null;
  interval: BillingInterval | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasCardSubscription: boolean;
}

export interface BillingProviders {
  stripe: { enabled: boolean; currency: BillingPriceCurrency };
  momo: { enabled: boolean; currency: BillingPriceCurrency };
  bank: {
    enabled: boolean;
    currency: BillingPriceCurrency;
    bankName: string | null;
    accountName: string | null;
    accountNumber: string | null;
    bin: string | null;
  };
}

export interface BillingOverview {
  plan: BillingPlanId;
  subscription: BillingSubscription | null;
  plans: BillingPlan[];
  providers: BillingProviders;
  payments: BillingPayment[];
}

export interface BankTransferInfo {
  bankName: string;
  accountName: string;
  accountNumber: string;
  bin: string;
  memo: string;
  qrUrl: string;
  amount: number;
  currency: string;
}

export interface BillingCheckoutResult {
  payment: BillingPayment;
  checkoutUrl: string | null;
  bank: BankTransferInfo | null;
}
