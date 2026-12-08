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
];

export const EXPORT_COLUMNS = [
  { key: "ownerName", label: "Deal Owner" },
  { key: "title", label: "Deal Title" },
  { key: "companyName", label: "Company" },
  { key: "contactName", label: "Contact" },
  { key: "stage", label: "Stage" },
  { key: "value", label: "Value" },
  { key: "currency", label: "Currency" },
  { key: "expectedCloseAt", label: "Expected Close Date" },
  { key: "description", label: "Description" },
  { key: "createdAt", label: "Created At" },
  { key: "updatedAt", label: "Updated At" },
] as const;

export const CORE_EXPORT_COLUMN_KEYS = [
  "title",
  "companyName",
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
  companyId: "",
  minValue: "",
  maxValue: "",
  expectedCloseFrom: "",
  expectedCloseTo: "",
};

export const EMPTY_DEAL_FORM: DealFormValues = {
  ownerId: "",
  companyId: "",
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
    companyId: deal.companyId ?? "",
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

export function getStageLabel(stage: DealStage): string {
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
): string {
  if (value === null || Number.isNaN(value)) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString()}`;
  }
}

export function formatDealDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

export function countActiveFilters(filters: DealFilters): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.stage.length > 0) count += 1;
  if (filters.ownerId) count += 1;
  if (filters.companyId) count += 1;
  if (filters.minValue.trim() || filters.maxValue.trim()) count += 1;
  if (filters.expectedCloseFrom.trim() || filters.expectedCloseTo.trim()) {
    count += 1;
  }
  return count;
}
