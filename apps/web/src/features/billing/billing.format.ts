import type {
  BillingPaymentStatus,
  BillingProviderId,
} from "./billing.types";

export function formatBillingAmount(
  amount: number,
  currency: string,
  locale: string,
): string {
  const code = currency.toUpperCase();
  const value = code === "VND" ? amount : amount / 100;
  try {
    return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: code === "VND" ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toLocaleString()} ${code}`;
  }
}

export function formatBillingDate(
  value: string | null,
  locale: string,
): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(locale === "vi" ? "vi-VN" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export const BILLING_PROVIDER_LABELS: Record<BillingProviderId, string> = {
  STRIPE: "Card",
  MOMO: "MoMo",
  BANK: "Bank transfer",
};

export const BILLING_STATUS_LABELS: Record<BillingPaymentStatus, string> = {
  PENDING: "Pending",
  AWAITING_REVIEW: "Awaiting review",
  PAID: "Paid",
  FAILED: "Failed",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

export function billingStatusClass(status: BillingPaymentStatus): string {
  if (status === "PAID") return "bg-emerald-50 text-emerald-800";
  if (status === "AWAITING_REVIEW") return "bg-amber-50 text-amber-900";
  if (status === "FAILED") return "bg-red-50 text-red-700";
  if (status === "PENDING") return "bg-slate-100 text-slate-700";
  return "bg-slate-100 text-slate-500";
}
