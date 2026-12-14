import { apiFetch } from "@/lib/api-client";
import type {
  BillingCheckoutResult,
  BillingInterval,
  BillingOverview,
  BillingPayment,
  BillingPlanId,
  BillingProviderId,
  WorkspaceEntitlements,
} from "./billing.types";

export function fetchBillingOverview(tenantSlug: string) {
  return apiFetch<BillingOverview>("/api/billing", { tenantSlug });
}

export function fetchWorkspaceEntitlements(
  tenantSlug: string,
  options?: { skipAuthRedirect?: boolean },
) {
  return apiFetch<WorkspaceEntitlements>("/api/billing/entitlements", {
    tenantSlug,
    skipAuthRedirect: options?.skipAuthRedirect,
  });
}

export function createBillingCheckout(
  tenantSlug: string,
  payload: {
    plan: BillingPlanId;
    interval: BillingInterval;
    provider: BillingProviderId;
  },
) {
  return apiFetch<BillingCheckoutResult>("/api/billing/checkout", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

export function markBankTransferSent(tenantSlug: string, paymentId: string) {
  return apiFetch<BillingPayment>(
    `/api/billing/payments/${paymentId}/transferred`,
    { method: "POST", tenantSlug },
  );
}

export function confirmBankTransfer(tenantSlug: string, paymentId: string) {
  return apiFetch<BillingPayment>(
    `/api/billing/payments/${paymentId}/confirm`,
    { method: "POST", tenantSlug },
  );
}

export function rejectBankTransfer(tenantSlug: string, paymentId: string) {
  return apiFetch<BillingPayment>(
    `/api/billing/payments/${paymentId}/reject`,
    { method: "POST", tenantSlug },
  );
}

export function createBillingPortal(tenantSlug: string) {
  return apiFetch<{ url: string | null }>("/api/billing/portal", {
    method: "POST",
    tenantSlug,
  });
}

export function cancelBillingSubscription(tenantSlug: string) {
  return apiFetch<BillingOverview>("/api/billing/subscription/cancel", {
    method: "POST",
    tenantSlug,
  });
}

export function resumeBillingSubscription(tenantSlug: string) {
  return apiFetch<BillingOverview>("/api/billing/subscription/resume", {
    method: "POST",
    tenantSlug,
  });
}
