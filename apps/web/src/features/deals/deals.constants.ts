import { getLocaleTag, type LocaleCode } from "@/lib/i18n/locales";
import type {
  DealFilters,
  DealFormValues,
  DealRecord,
  DealStage,
} from "./deals.types";

export const DEAL_STAGE_OPTIONS: { value: DealStage; label: string }[] = [
  { value: "LEAD", label: "Lead" },
  { value: "QUALIFIED", label: "Qualified" },
  { value: "PROPOSAL", label: "Proposal" },
  { value: "NEGOTIATION", label: "Negotiation" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost" },
];

const DEAL_STAGE_LABELS_VI: Record<DealStage, string> = {
  LEAD: "Khách hàng tiềm năng",
  QUALIFIED: "Đạt tiêu chuẩn",
  PROPOSAL: "Đề xuất",
  NEGOTIATION: "Đàm phán",
  WON: "Thành công",
  LOST: "Thất bại",
};

export function getDealStageOptions(
  locale: LocaleCode,
): { value: DealStage; label: string }[] {
  if (locale !== "vi") return DEAL_STAGE_OPTIONS;
  return DEAL_STAGE_OPTIONS.map((item) => ({
    value: item.value,
    label: DEAL_STAGE_LABELS_VI[item.value] ?? item.label,
  }));
}

export const CURRENCY_OPTIONS: { value: string; label: string }[] = [
  { value: "USD", label: "USD — US Dollar" },
  { value: "EUR", label: "EUR — Euro" },
  { value: "GBP", label: "GBP — British Pound" },
  { value: "CAD", label: "CAD — Canadian Dollar" },
  { value: "AUD", label: "AUD — Australian Dollar" },
  { value: "JPY", label: "JPY — Japanese Yen" },
  { value: "CHF", label: "CHF — Swiss Franc" },
  { value: "INR", label: "INR — Indian Rupee" },
  { value: "BRL", label: "BRL — Brazilian Real" },
  { value: "SEK", label: "SEK — Swedish Krona" },
  { value: "SGD", label: "SGD — Singapore Dollar" },
  { value: "VND", label: "VND — Vietnamese Dong" },
];

const CURRENCY_LABELS_VI: Record<string, string> = {
  USD: "USD — Đô la Mỹ",
  EUR: "EUR — Euro",
  GBP: "GBP — Bảng Anh",
  CAD: "CAD — Đô la Canada",
  AUD: "AUD — Đô la Úc",
  JPY: "JPY — Yên Nhật",
  CHF: "CHF — Franc Thụy Sĩ",
  INR: "INR — Rupee Ấn Độ",
  BRL: "BRL — Real Brazil",
  SEK: "SEK — Krona Thụy Điển",
  SGD: "SGD — Đô la Singapore",
  VND: "VND — Đồng Việt Nam",
};

export function getCurrencyOptions(
  locale: LocaleCode,
): { value: string; label: string }[] {
  if (locale !== "vi") return CURRENCY_OPTIONS;
  return CURRENCY_OPTIONS.map((item) => ({
    value: item.value,
    label: CURRENCY_LABELS_VI[item.value] ?? item.label,
  }));
}

export const EXPORT_COLUMNS = [
  { key: "ownerName", label: "Deal Owner" },
  { key: "title", label: "Deal Title" },
  { key: "accountName", label: "Account" },
  { key: "contactName", label: "Contact" },
  { key: "stage", label: "Stage" },
  { key: "value", label: "Value" },
  { key: "currency", label: "Currency" },
  { key: "expectedCloseAt", label: "Expected Close Date" },
  { key: "description", label: "Description" },
  { key: "createdAt", label: "Created At" },
  { key: "updatedAt", label: "Updated At" },
] as const;

const EXPORT_COLUMN_LABELS_VI: Record<
  (typeof EXPORT_COLUMNS)[number]["key"],
  string
> = {
  ownerName: "Người phụ trách",
  title: "Tên cơ hội",
  accountName: "Công ty",
  contactName: "Liên hệ",
  stage: "Giai đoạn",
  value: "Giá trị",
  currency: "Tiền tệ",
  expectedCloseAt: "Ngày chốt dự kiến",
  description: "Mô tả",
  createdAt: "Ngày tạo",
  updatedAt: "Cập nhật lần cuối",
};

export function getExportColumns(
  locale: LocaleCode,
): { key: (typeof EXPORT_COLUMNS)[number]["key"]; label: string }[] {
  if (locale !== "vi") {
    return EXPORT_COLUMNS.map((col) => ({ key: col.key, label: col.label }));
  }
  return EXPORT_COLUMNS.map((col) => ({
    key: col.key,
    label: EXPORT_COLUMN_LABELS_VI[col.key] ?? col.label,
  }));
}

export const CORE_EXPORT_COLUMN_KEYS = [
  "title",
  "accountName",
  "contactName",
  "stage",
  "value",
  "currency",
  "expectedCloseAt",
  "ownerName",
];

export const EMPTY_DEAL_FILTERS: DealFilters = {
  search: "",
  stage: [],
  ownerId: "",
  accountId: "",
  minValue: "",
  maxValue: "",
  expectedCloseFrom: "",
  expectedCloseTo: "",
};

export const EMPTY_DEAL_FORM: DealFormValues = {
  ownerId: "",
  accountId: "",
  contactId: "",
  title: "",
  value: null,
  currency: "USD",
  stage: "LEAD",
  expectedCloseAt: "",
  description: "",
};

export function dealToFormValues(deal: DealRecord): DealFormValues {
  return {
    ownerId: deal.ownerId ?? "",
    accountId: deal.accountId ?? "",
    contactId: deal.contactId ?? "",
    title: deal.title,
    value: deal.value,
    currency: deal.currency,
    stage: deal.stage,
    expectedCloseAt: deal.expectedCloseAt
      ? deal.expectedCloseAt.slice(0, 10)
      : "",
    description: deal.description ?? "",
  };
}

export function getStageLabel(
  stage: DealStage,
  locale: LocaleCode = "en",
): string {
  if (locale === "vi") {
    return DEAL_STAGE_LABELS_VI[stage] ?? stage;
  }
  return (
    DEAL_STAGE_OPTIONS.find((item) => item.value === stage)?.label ?? stage
  );
}

export const STAGE_BADGE_CLASSES: Record<DealStage, string> = {
  LEAD: "bg-blue-50 text-blue-700 border-blue-200",
  QUALIFIED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PROPOSAL: "bg-amber-50 text-amber-800 border-amber-200",
  NEGOTIATION: "bg-violet-50 text-violet-700 border-violet-200",
  WON: "bg-emerald-50 text-emerald-700 border-emerald-200",
  LOST: "bg-rose-50 text-rose-700 border-rose-200",
};

export function formatDealValue(
  value: number | null,
  currency: string,
  locale: LocaleCode = "en",
): string {
  if (value === null || Number.isNaN(value)) return "—";
  const tag = getLocaleTag(locale);
  try {
    return new Intl.NumberFormat(tag, {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: currency === "VND" || currency === "JPY" ? 0 : 2,
      maximumFractionDigits: currency === "VND" || currency === "JPY" ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString(tag)}`;
  }
}

export function formatDealDate(
  value: string | null,
  locale: LocaleCode = "en",
): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(getLocaleTag(locale), {
    timeZone: "UTC",
  });
}

export function countActiveFilters(filters: DealFilters): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.stage.length > 0) count += 1;
  if (filters.ownerId) count += 1;
  if (filters.accountId) count += 1;
  if (filters.minValue.trim() || filters.maxValue.trim()) count += 1;
  if (filters.expectedCloseFrom.trim() || filters.expectedCloseTo.trim()) {
    count += 1;
  }
  return count;
}
