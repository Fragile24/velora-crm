export type BillingProviderId = "STRIPE" | "MOMO" | "BANK";
export type BillingInterval = "MONTHLY" | "YEARLY";
export type BillingPriceCurrency = "USD" | "VND";
export type BillingPlanId = "FREE" | "PRO" | "ENTERPRISE";

export type PlanFeature =
  | "campaigns"
  | "bulkActions"
  | "massEmail"
  | "dataExport"
  | "customDashboards"
  | "dashboardRoleVisibility"
  | "customRoles"
  | "auditLogs";

export interface PlanLimits {
  maxMembers: number | null;
  maxRecords: number | null;
  maxStorageBytes: number | null;
  maxCustomDashboards: number | null;
}

export type PlanFeatureMap = Record<PlanFeature, boolean>;

export interface WorkspaceUsage {
  members: number;
  activeMembers: number;
  pendingInvitations: number;
  records: number;
  storageBytes: number;
  customDashboards: number;
}

export interface WorkspaceEntitlements {
  plan: BillingPlanId;
  planName: string;
  limits: PlanLimits;
  entitlements: PlanFeatureMap;
  usage: WorkspaceUsage;
}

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
  recommended: boolean;
  features: string[];
  limits: PlanLimits;
  entitlements: PlanFeatureMap;
  prices: Record<BillingPriceCurrency, Record<BillingInterval, number>>;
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
  planName: string;
  subscription: BillingSubscription | null;
  usage: WorkspaceUsage;
  plans: BillingPlan[];
  providers: BillingProviders;
  payments: BillingPayment[];
  canReviewBankTransfers: boolean;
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
