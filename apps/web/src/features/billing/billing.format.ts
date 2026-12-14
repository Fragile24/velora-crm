import type {
  BillingPaymentStatus,
  BillingPlan,
  BillingPlanId,
  BillingProviderId,
} from "./billing.types";

export const PLAN_LABELS: Record<BillingPlanId, string> = {
  FREE: "Starter",
  PRO: "Growth",
  ENTERPRISE: "Scale",
};

const VI_PLAN_COPY: Record<
  BillingPlanId,
  { summary: string; features: readonly string[] }
> = {
  FREE: {
    summary: "CRM cốt lõi cho nhà sáng lập và nhóm nhỏ mới bắt đầu.",
    features: [
      "Tối đa 3 thành viên trong nhóm",
      "Tối đa 500 bản ghi CRM (khách hàng tiềm năng, liên hệ, tổ chức, cơ hội)",
      "25 MB dung lượng lưu trữ tài liệu",
      "Công việc, cuộc gọi, cuộc họp, ghi chú và dòng thời gian bản ghi",
      "Bảng điều khiển phân tích tích hợp sẵn",
    ],
  },
  PRO: {
    summary: "Giá trọn gói cho đội ngũ bán hàng vận hành quy trình mỗi ngày.",
    features: [
      "Tối đa 15 thành viên (không tính phí theo từng người dùng)",
      "Tối đa 25.000 bản ghi CRM và 1 GB lưu trữ tài liệu",
      "Chiến dịch tiếp thị và gắn nguồn khách hàng tiềm năng",
      "Cập nhật hàng loạt, gửi email hàng loạt và xuất CSV/JSON",
      "Tối đa 5 bảng điều khiển phân tích tùy chỉnh",
    ],
  },
  ENTERPRISE: {
    summary: "Quy mô không giới hạn với phân quyền tùy chỉnh và kiểm toán.",
    features: [
      "Không giới hạn thành viên và bản ghi CRM",
      "25 GB dung lượng lưu trữ tài liệu",
      "Không giới hạn bảng điều khiển tùy chỉnh kèm phân quyền hiển thị",
      "Vai trò tùy chỉnh và bộ quyền chi tiết",
      "Nhật ký kiểm toán tổ chức đầy đủ và hỗ trợ ưu tiên",
    ],
  },
};

export function getLocalizedPlanCopy(
  plan: BillingPlan,
  locale: string,
): { summary: string; features: readonly string[] } {
  if (locale === "vi") {
    return VI_PLAN_COPY[plan.id] ?? { summary: plan.summary, features: plan.features };
  }
  return { summary: plan.summary, features: plan.features };
}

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
      maximumFractionDigits: code === "VND" || Number.isInteger(value) ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toLocaleString()} ${code}`;
  }
}

export function formatStorageBytes(bytes: number): string {
  if (bytes <= 0) return "0 MB";
  const gb = 1024 * 1024 * 1024;
  if (bytes >= gb) {
    const value = bytes / gb;
    return `${Number.isInteger(value) ? value : value.toFixed(1)} GB`;
  }
  const mb = 1024 * 1024;
  if (bytes >= mb) {
    const value = bytes / mb;
    return `${value >= 10 || Number.isInteger(value) ? Math.round(value) : value.toFixed(1)} MB`;
  }
  const kb = 1024;
  return `${Math.max(1, Math.round(bytes / kb))} KB`;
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

const BILLING_PROVIDER_LABELS_VI: Record<BillingProviderId, string> = {
  STRIPE: "Thẻ quốc tế",
  MOMO: "Ví MoMo",
  BANK: "Chuyển khoản",
};

export function getBillingProviderLabel(
  provider: BillingProviderId,
  locale: string,
): string {
  return locale === "vi"
    ? BILLING_PROVIDER_LABELS_VI[provider]
    : BILLING_PROVIDER_LABELS[provider];
}

export const BILLING_STATUS_LABELS: Record<BillingPaymentStatus, string> = {
  PENDING: "Pending",
  AWAITING_REVIEW: "Awaiting review",
  PAID: "Paid",
  FAILED: "Failed",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

const BILLING_STATUS_LABELS_VI: Record<BillingPaymentStatus, string> = {
  PENDING: "Đang chờ",
  AWAITING_REVIEW: "Chờ xác nhận",
  PAID: "Đã thanh toán",
  FAILED: "Thất bại",
  EXPIRED: "Hết hạn",
  CANCELLED: "Đã hủy",
};

export function getBillingStatusLabel(
  status: BillingPaymentStatus,
  locale: string,
): string {
  return locale === "vi"
    ? BILLING_STATUS_LABELS_VI[status]
    : BILLING_STATUS_LABELS[status];
}

export function billingStatusClass(status: BillingPaymentStatus): string {
  if (status === "PAID") return "bg-emerald-50 text-emerald-800";
  if (status === "AWAITING_REVIEW") return "bg-amber-50 text-amber-900";
  if (status === "FAILED") return "bg-red-50 text-red-700";
  if (status === "PENDING") return "bg-slate-100 text-slate-700";
  return "bg-slate-100 text-slate-500";
}
