import type { LocaleCode } from "@/lib/i18n/locales";
import type {
  AccountFilters,
  AccountFormValues,
  AccountRecord,
  AccountType,
} from "./accounts.types";

export const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: "ANALYST", label: "Analyst" },
  { value: "COMPETITOR", label: "Competitor" },
  { value: "CUSTOMER", label: "Customer" },
  { value: "DISTRIBUTOR", label: "Distributor" },
  { value: "INTEGRATOR", label: "Integrator" },
  { value: "INVESTOR", label: "Investor" },
  { value: "PARTNER", label: "Partner" },
  { value: "PRESS", label: "Press" },
  { value: "PROSPECT", label: "Prospect" },
  { value: "RESELLER", label: "Reseller" },
  { value: "VENDOR", label: "Vendor" },
  { value: "OTHER", label: "Other" },
];

export const ACCOUNT_TYPE_VI_LABELS: Record<AccountType, string> = {
  ANALYST: "Chuyên gia phân tích",
  COMPETITOR: "Đối thủ cạnh tranh",
  CUSTOMER: "Khách hàng",
  DISTRIBUTOR: "Nhà phân phối",
  INTEGRATOR: "Đơn vị tích hợp",
  INVESTOR: "Nhà đầu tư",
  PARTNER: "Đối tác",
  PRESS: "Báo chí",
  PROSPECT: "Khách hàng triển vọng",
  RESELLER: "Đại lý bán lại",
  VENDOR: "Nhà cung cấp",
  OTHER: "Khác",
};

export function getAccountTypeOptions(
  locale: LocaleCode = "en",
): { value: AccountType; label: string }[] {
  if (locale !== "vi") return ACCOUNT_TYPE_OPTIONS;
  return ACCOUNT_TYPE_OPTIONS.map((option) => ({
    value: option.value,
    label: ACCOUNT_TYPE_VI_LABELS[option.value] ?? option.label,
  }));
}

export const INDUSTRY_OPTIONS = [
  "SaaS",
  "Technology",
  "Finance",
  "Healthcare",
  "Manufacturing",
  "Retail",
  "Logistics",
  "Energy",
  "Consulting",
  "Education",
  "Telecommunications",
  "Real Estate",
  "Media",
  "Hospitality",
  "Transportation",
  "Agriculture",
  "Other",
];

export const INDUSTRY_VI_LABELS: Record<string, string> = {
  SaaS: "SaaS",
  Technology: "Công nghệ",
  Finance: "Tài chính",
  Healthcare: "Y tế",
  Manufacturing: "Sản xuất",
  Retail: "Bán lẻ",
  Logistics: "Logistics",
  Energy: "Năng lượng",
  Consulting: "Tư vấn",
  Education: "Giáo dục",
  Telecommunications: "Viễn thông",
  "Real Estate": "Bất động sản",
  Media: "Truyền thông",
  Hospitality: "Nhà hàng & Khách sạn",
  Transportation: "Vận tải",
  Agriculture: "Nông nghiệp",
  Other: "Khác",
};

export function getIndustryLabel(
  industry: string,
  locale: LocaleCode = "en",
): string {
  if (locale !== "vi") return industry;
  return INDUSTRY_VI_LABELS[industry] ?? industry;
}

export function getIndustryOptions(
  locale: LocaleCode = "en",
): { value: string; label: string }[] {
  return INDUSTRY_OPTIONS.map((industry) => ({
    value: industry,
    label: getIndustryLabel(industry, locale),
  }));
}

export const EXPORT_COLUMNS = [
  { key: "ownerName", label: "Account Owner" },
  { key: "name", label: "Account Name" },
  { key: "domain", label: "Domain" },
  { key: "type", label: "Type" },
  { key: "industry", label: "Industry" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "fax", label: "Fax" },
  { key: "website", label: "Website" },
  { key: "noOfEmployees", label: "No. of Employees" },
  { key: "annualRevenue", label: "Annual Revenue" },
  { key: "country", label: "Country / Region" },
  { key: "building", label: "Flat / House No. / Building" },
  { key: "street", label: "Street Address" },
  { key: "city", label: "City" },
  { key: "state", label: "State / Province" },
  { key: "zipCode", label: "Zip / Postal Code" },
  { key: "coordinates", label: "Coordinates" },
  { key: "description", label: "Description" },
  { key: "contactCount", label: "Contacts" },
  { key: "dealCount", label: "Deals" },
  { key: "createdAt", label: "Created At" },
  { key: "updatedAt", label: "Updated At" },
] as const;

type ExportColumnKey = (typeof EXPORT_COLUMNS)[number]["key"];

export const EXPORT_COLUMN_VI_LABELS: Record<ExportColumnKey, string> = {
  ownerName: "Người phụ trách",
  name: "Tên công ty",
  domain: "Tên miền",
  type: "Loại",
  industry: "Ngành nghề",
  email: "Email",
  phone: "Điện thoại",
  fax: "Fax",
  website: "Website",
  noOfEmployees: "Số nhân viên",
  annualRevenue: "Doanh thu năm",
  country: "Quốc gia / Khu vực",
  building: "Số nhà / Căn hộ / Tòa nhà",
  street: "Đường / Phố",
  city: "Thành phố",
  state: "Tỉnh / Bang",
  zipCode: "Mã bưu chính",
  coordinates: "Tọa độ",
  description: "Mô tả",
  contactCount: "Liên hệ",
  dealCount: "Cơ hội",
  createdAt: "Ngày tạo",
  updatedAt: "Cập nhật lúc",
};

export function getExportColumns(
  locale: LocaleCode = "en",
): { key: ExportColumnKey; label: string }[] {
  return EXPORT_COLUMNS.map((column) => ({
    key: column.key,
    label: locale === "vi" ? EXPORT_COLUMN_VI_LABELS[column.key] : column.label,
  }));
}

export const CORE_EXPORT_COLUMN_KEYS = [
  "name",
  "domain",
  "type",
  "industry",
  "email",
  "phone",
  "website",
  "noOfEmployees",
  "annualRevenue",
  "ownerName",
  "city",
  "country",
  "contactCount",
  "dealCount",
];

export const EMPTY_ACCOUNT_FILTERS: AccountFilters = {
  search: "",
  type: [],
  ownerId: "",
  industry: "",
  country: "",
  city: "",
  minRevenue: "",
  maxRevenue: "",
};

export const EMPTY_ACCOUNT_FORM: AccountFormValues = {
  ownerId: "",
  name: "",
  avatarUrl: "",
  domain: "",
  type: "PROSPECT",
  industry: "",
  email: "",
  phone: "",
  fax: "",
  website: "",
  noOfEmployees: null,
  annualRevenue: null,
  country: "",
  building: "",
  street: "",
  city: "",
  state: "",
  zipCode: "",
  coordinates: "",
  description: "",
};

export function accountToFormValues(account: AccountRecord): AccountFormValues {
  return {
    ownerId: account.ownerId ?? "",
    name: account.name,
    avatarUrl: account.avatarUrl ?? "",
    domain: account.domain ?? "",
    type: account.type,
    industry: account.industry ?? "",
    email: account.email ?? "",
    phone: account.phone ?? "",
    fax: account.fax ?? "",
    website: account.website ?? "",
    noOfEmployees: account.noOfEmployees,
    annualRevenue: account.annualRevenue,
    country: account.country ?? "",
    building: account.building ?? "",
    street: account.street ?? "",
    city: account.city ?? "",
    state: account.state ?? "",
    zipCode: account.zipCode ?? "",
    coordinates: account.coordinates ?? "",
    description: account.description ?? "",
  };
}

export function getAccountTypeLabel(
  type: AccountType,
  locale: LocaleCode = "en",
): string {
  if (locale === "vi") {
    return ACCOUNT_TYPE_VI_LABELS[type] ?? type;
  }
  return (
    ACCOUNT_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type
  );
}

export const TYPE_BADGE_CLASSES: Record<AccountType, string> = {
  ANALYST: "bg-slate-100 text-slate-700 border-slate-200",
  COMPETITOR: "bg-rose-50 text-rose-700 border-rose-200",
  CUSTOMER: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DISTRIBUTOR: "bg-amber-50 text-amber-800 border-amber-200",
  INTEGRATOR: "bg-indigo-50 text-indigo-700 border-indigo-200",
  INVESTOR: "bg-violet-50 text-violet-700 border-violet-200",
  PARTNER: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PRESS: "bg-sky-50 text-sky-700 border-sky-200",
  PROSPECT: "bg-blue-50 text-blue-700 border-blue-200",
  RESELLER: "bg-amber-50 text-amber-800 border-amber-200",
  VENDOR: "bg-slate-100 text-slate-700 border-slate-200",
  OTHER: "bg-slate-100 text-slate-700 border-slate-200",
};

const revenueFormatters: Record<LocaleCode, Intl.NumberFormat> = {
  en: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
  vi: new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
};

export function formatAccountRevenue(
  value: number | null,
  locale: LocaleCode = "en",
): string {
  if (value === null || Number.isNaN(value)) return "—";
  return revenueFormatters[locale].format(value);
}

export function countActiveFilters(filters: AccountFilters): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.type.length > 0) count += 1;
  if (filters.ownerId) count += 1;
  if (filters.industry.trim()) count += 1;
  if (filters.country.trim()) count += 1;
  if (filters.city.trim()) count += 1;
  if (filters.minRevenue.trim() || filters.maxRevenue.trim()) count += 1;
  return count;
}
