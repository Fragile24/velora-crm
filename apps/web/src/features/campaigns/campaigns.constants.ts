import { getLocaleTag, type LocaleCode } from "@/lib/i18n/locales";
import type {
  CampaignFilters,
  CampaignFormValues,
  CampaignRecord,
  CampaignStatus,
  CampaignType,
} from "./campaigns.types";

export const CAMPAIGN_TYPE_OPTIONS: {
  value: CampaignType;
  label: string;
}[] = [
  { value: "EMAIL", label: "Email" },
  { value: "SOCIAL", label: "Social" },
  { value: "WEBINAR", label: "Webinar" },
  { value: "EVENT", label: "Event" },
  { value: "DIRECT_MAIL", label: "Direct Mail" },
  { value: "TELEMARKETING", label: "Telemarketing" },
  { value: "OTHER", label: "Other" },
];

export const CAMPAIGN_STATUS_OPTIONS: {
  value: CampaignStatus;
  label: string;
}[] = [
  { value: "PLANNED", label: "Planned" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const EXPORT_COLUMNS = [
  { key: "ownerName", label: "Campaign Owner" },
  { key: "name", label: "Campaign Name" },
  { key: "type", label: "Type" },
  { key: "status", label: "Status" },
  { key: "startDate", label: "Start Date" },
  { key: "endDate", label: "End Date" },
  { key: "budget", label: "Budget" },
  { key: "expectedRevenue", label: "Expected Revenue" },
  { key: "description", label: "Description" },
  { key: "createdAt", label: "Created At" },
  { key: "updatedAt", label: "Updated At" },
] as const;

export const CORE_EXPORT_COLUMN_KEYS = [
  "name",
  "type",
  "status",
  "startDate",
  "endDate",
  "budget",
  "expectedRevenue",
  "ownerName",
];

export const EMPTY_CAMPAIGN_FILTERS: CampaignFilters = {
  search: "",
  type: [],
  status: [],
  ownerId: "",
  startFrom: "",
  startTo: "",
  minBudget: "",
  maxBudget: "",
};

export const EMPTY_CAMPAIGN_FORM: CampaignFormValues = {
  ownerId: "",
  name: "",
  type: "EMAIL",
  status: "PLANNED",
  startDate: "",
  endDate: "",
  budget: null,
  expectedRevenue: null,
  description: "",
};

export function campaignToFormValues(
  campaign: CampaignRecord,
): CampaignFormValues {
  return {
    ownerId: campaign.ownerId ?? "",
    name: campaign.name,
    type: campaign.type,
    status: campaign.status,
    startDate: campaign.startDate ? campaign.startDate.slice(0, 10) : "",
    endDate: campaign.endDate ? campaign.endDate.slice(0, 10) : "",
    budget: campaign.budget,
    expectedRevenue: campaign.expectedRevenue,
    description: campaign.description ?? "",
  };
}

const CAMPAIGN_TYPE_VI_LABELS: Record<CampaignType, string> = {
  EMAIL: "Email",
  SOCIAL: "Mạng xã hội",
  WEBINAR: "Hội thảo trực tuyến",
  EVENT: "Sự kiện",
  DIRECT_MAIL: "Thư trực tiếp",
  TELEMARKETING: "Tiếp thị qua điện thoại",
  OTHER: "Khác",
};

const CAMPAIGN_STATUS_VI_LABELS: Record<CampaignStatus, string> = {
  PLANNED: "Đã lên kế hoạch",
  IN_PROGRESS: "Đang triển khai",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

const EXPORT_COLUMN_VI_LABELS: Record<
  (typeof EXPORT_COLUMNS)[number]["key"],
  string
> = {
  ownerName: "Người phụ trách",
  name: "Tên chiến dịch",
  type: "Loại",
  status: "Trạng thái",
  startDate: "Ngày bắt đầu",
  endDate: "Ngày kết thúc",
  budget: "Ngân sách",
  expectedRevenue: "Doanh thu dự kiến",
  description: "Mô tả",
  createdAt: "Ngày tạo",
  updatedAt: "Cập nhật lần cuối",
};

export function getCampaignTypeLabel(
  type: CampaignType,
  locale: LocaleCode = "en",
): string {
  if (locale === "vi") {
    return CAMPAIGN_TYPE_VI_LABELS[type] ?? type;
  }
  return CAMPAIGN_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type;
}

export function getCampaignStatusLabel(
  status: CampaignStatus,
  locale: LocaleCode = "en",
): string {
  if (locale === "vi") {
    return CAMPAIGN_STATUS_VI_LABELS[status] ?? status;
  }
  return (
    CAMPAIGN_STATUS_OPTIONS.find((item) => item.value === status)?.label ??
    status
  );
}

export function getCampaignTypeOptions(
  locale: LocaleCode,
): { value: CampaignType; label: string }[] {
  return CAMPAIGN_TYPE_OPTIONS.map((item) => ({
    value: item.value,
    label: getCampaignTypeLabel(item.value, locale),
  }));
}

export function getCampaignStatusOptions(
  locale: LocaleCode,
): { value: CampaignStatus; label: string }[] {
  return CAMPAIGN_STATUS_OPTIONS.map((item) => ({
    value: item.value,
    label: getCampaignStatusLabel(item.value, locale),
  }));
}

export function getCampaignExportColumns(locale: LocaleCode): {
  key: (typeof EXPORT_COLUMNS)[number]["key"];
  label: string;
}[] {
  return EXPORT_COLUMNS.map((column) => ({
    key: column.key,
    label: locale === "vi" ? EXPORT_COLUMN_VI_LABELS[column.key] : column.label,
  }));
}

export const TYPE_BADGE_CLASSES: Record<CampaignType, string> = {
  EMAIL: "bg-blue-50 text-blue-700 border-blue-200",
  SOCIAL: "bg-indigo-50 text-indigo-700 border-indigo-200",
  WEBINAR: "bg-violet-50 text-violet-700 border-violet-200",
  EVENT: "bg-amber-50 text-amber-800 border-amber-200",
  DIRECT_MAIL: "bg-slate-100 text-slate-700 border-slate-200",
  TELEMARKETING: "bg-sky-50 text-sky-700 border-sky-200",
  OTHER: "bg-slate-100 text-slate-700 border-slate-200",
};

export const STATUS_BADGE_CLASSES: Record<CampaignStatus, string> = {
  PLANNED: "bg-slate-100 text-slate-700 border-slate-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCampaignMoney(
  value: number | null,
  locale: LocaleCode = "en",
): string {
  if (value === null || Number.isNaN(value)) return "—";
  if (locale === "en") return moneyFormatter.format(value);
  return new Intl.NumberFormat(getLocaleTag(locale), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCampaignDate(
  value: string | null,
  locale: LocaleCode = "en",
): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(getLocaleTag(locale), {
    timeZone: "UTC",
  });
}

export function countActiveFilters(filters: CampaignFilters): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.type.length > 0) count += 1;
  if (filters.status.length > 0) count += 1;
  if (filters.ownerId) count += 1;
  if (filters.startFrom.trim() || filters.startTo.trim()) count += 1;
  if (filters.minBudget.trim() || filters.maxBudget.trim()) count += 1;
  return count;
}
