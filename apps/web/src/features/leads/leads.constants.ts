import type { LocaleCode } from "@/lib/i18n/locales";
import type {
  LeadFilters,
  LeadFormValues,
  LeadRating,
  LeadRecord,
  LeadSource,
  LeadStatus,
} from "./leads.types";

export const LEAD_STATUS_OPTIONS: { value: LeadStatus; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "ATTEMPTED_TO_CONTACT", label: "Attempted to Contact" },
  { value: "CONTACT_IN_FUTURE", label: "Contact in Future" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "PRE_QUALIFIED", label: "Pre-Qualified" },
  { value: "NOT_CONTACTED", label: "Not Contacted" },
  { value: "NOT_QUALIFIED", label: "Not Qualified" },
  { value: "LOST_LEAD", label: "Lost Lead" },
  { value: "JUNK_LEAD", label: "Junk Lead" },
];

export const LEAD_SOURCE_OPTIONS: { value: LeadSource; label: string }[] = [
  { value: "WEBSITE", label: "Website" },
  { value: "ADVERTISEMENT", label: "Advertisement" },
  { value: "COLD_CALL", label: "Cold Call" },
  { value: "EMPLOYEE_REFERRAL", label: "Employee Referral" },
  { value: "EXTERNAL_REFERRAL", label: "External Referral" },
  { value: "ONLINE_STORE", label: "Online Store" },
  { value: "PARTNER", label: "Partner" },
  { value: "PUBLIC_RELATIONS", label: "Public Relations" },
  { value: "SALES_EMAIL_ALIAS", label: "Sales Email Alias" },
  { value: "SEMINAR_PARTNER", label: "Seminar Partner" },
  { value: "INTERNAL_SEMINAR", label: "Internal Seminar" },
  { value: "TRADE_SHOW", label: "Trade Show" },
  { value: "WEB_DOWNLOAD", label: "Web Download" },
  { value: "WEB_RESEARCH", label: "Web Research" },
  { value: "CHAT", label: "Chat" },
  { value: "OTHER", label: "Other" },
];

export const LEAD_RATING_OPTIONS: { value: LeadRating; label: string }[] = [
  { value: "HOT", label: "Hot" },
  { value: "WARM", label: "Warm" },
  { value: "COLD", label: "Cold" },
  { value: "ACTIVE", label: "Active" },
  { value: "ACQUIRED", label: "Acquired" },
  { value: "MARKET_FAILED", label: "Market Failed" },
  { value: "PROJECT_CANCELLED", label: "Project Cancelled" },
  { value: "SHUT_DOWN", label: "Shut Down" },
];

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

export const EXPORT_COLUMNS = [
  { key: "ownerName", label: "Lead Owner" },
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "company", label: "Company" },
  { key: "title", label: "Title" },
  { key: "email", label: "Email" },
  { key: "secondaryEmail", label: "Secondary Email" },
  { key: "phone", label: "Phone" },
  { key: "mobile", label: "Mobile" },
  { key: "fax", label: "Fax" },
  { key: "website", label: "Website" },
  { key: "leadSource", label: "Lead Source" },
  { key: "leadStatus", label: "Lead Status" },
  { key: "industry", label: "Industry" },
  { key: "noOfEmployees", label: "No. of Employees" },
  { key: "annualRevenue", label: "Annual Revenue" },
  { key: "rating", label: "Rating" },
  { key: "emailOptOut", label: "Email Opt Out" },
  { key: "skypeId", label: "Skype ID" },
  { key: "twitter", label: "Twitter" },
  { key: "country", label: "Country / Region" },
  { key: "building", label: "Flat / House No. / Building" },
  { key: "street", label: "Street Address" },
  { key: "city", label: "City" },
  { key: "state", label: "State / Province" },
  { key: "zipCode", label: "Zip / Postal Code" },
  { key: "coordinates", label: "Coordinates" },
  { key: "description", label: "Description" },
  { key: "createdAt", label: "Created At" },
] as const;

export const CORE_EXPORT_COLUMN_KEYS = [
  "firstName",
  "lastName",
  "company",
  "title",
  "email",
  "phone",
  "leadSource",
  "leadStatus",
  "rating",
  "industry",
  "annualRevenue",
  "ownerName",
  "city",
  "country",
];

export const EMPTY_LEAD_FILTERS: LeadFilters = {
  search: "",
  leadStatus: [],
  leadSource: [],
  rating: [],
  industry: "",
  ownerId: "",
  country: "",
  city: "",
  emailOptOut: "",
  minRevenue: "",
  maxRevenue: "",
};

export const EMPTY_LEAD_FORM: LeadFormValues = {
  ownerId: "",
  firstName: "",
  lastName: "",
  company: "",
  avatarUrl: "",
  title: "",
  email: "",
  secondaryEmail: "",
  phone: "",
  mobile: "",
  fax: "",
  website: "",
  leadSource: "",
  leadStatus: "NEW",
  industry: "",
  noOfEmployees: null,
  annualRevenue: null,
  rating: "",
  emailOptOut: false,
  skypeId: "",
  twitter: "",
  country: "",
  building: "",
  street: "",
  city: "",
  state: "",
  zipCode: "",
  coordinates: "",
  description: "",
};

export function leadToFormValues(lead: LeadRecord): LeadFormValues {
  return {
    ownerId: lead.ownerId ?? "",
    firstName: lead.firstName ?? "",
    lastName: lead.lastName,
    company: lead.company,
    avatarUrl: lead.avatarUrl ?? "",
    title: lead.title ?? "",
    email: lead.email ?? "",
    secondaryEmail: lead.secondaryEmail ?? "",
    phone: lead.phone ?? "",
    mobile: lead.mobile ?? "",
    fax: lead.fax ?? "",
    website: lead.website ?? "",
    leadSource: lead.leadSource ?? "",
    leadStatus: lead.leadStatus,
    industry: lead.industry ?? "",
    noOfEmployees: lead.noOfEmployees,
    annualRevenue: lead.annualRevenue,
    rating: lead.rating ?? "",
    emailOptOut: lead.emailOptOut,
    skypeId: lead.skypeId ?? "",
    twitter: lead.twitter ?? "",
    country: lead.country ?? "",
    building: lead.building ?? "",
    street: lead.street ?? "",
    city: lead.city ?? "",
    state: lead.state ?? "",
    zipCode: lead.zipCode ?? "",
    coordinates: lead.coordinates ?? "",
    description: lead.description ?? "",
  };
}

export const LEAD_STATUS_LABELS_VI: Record<LeadStatus, string> = {
  NEW: "Mới",
  ATTEMPTED_TO_CONTACT: "Đã thử liên hệ",
  CONTACT_IN_FUTURE: "Liên hệ sau",
  CONTACTED: "Đã liên hệ",
  PRE_QUALIFIED: "Đủ điều kiện sơ bộ",
  NOT_CONTACTED: "Chưa liên hệ",
  NOT_QUALIFIED: "Không đủ điều kiện",
  LOST_LEAD: "Đã mất",
  JUNK_LEAD: "Không hợp lệ",
};

export const LEAD_SOURCE_LABELS_VI: Record<LeadSource, string> = {
  WEBSITE: "Website",
  ADVERTISEMENT: "Quảng cáo",
  COLD_CALL: "Gọi điện tiếp cận",
  EMPLOYEE_REFERRAL: "Nhân viên giới thiệu",
  EXTERNAL_REFERRAL: "Giới thiệu từ bên ngoài",
  ONLINE_STORE: "Cửa hàng trực tuyến",
  PARTNER: "Đối tác",
  PUBLIC_RELATIONS: "Quan hệ công chúng",
  SALES_EMAIL_ALIAS: "Email bán hàng",
  SEMINAR_PARTNER: "Hội thảo đối tác",
  INTERNAL_SEMINAR: "Hội thảo nội bộ",
  TRADE_SHOW: "Triển lãm thương mại",
  WEB_DOWNLOAD: "Tải từ web",
  WEB_RESEARCH: "Nghiên cứu trên web",
  CHAT: "Trò chuyện trực tuyến",
  OTHER: "Khác",
};

export const LEAD_RATING_LABELS_VI: Record<LeadRating, string> = {
  HOT: "Nóng",
  WARM: "Ấm",
  COLD: "Lạnh",
  ACTIVE: "Đang hoạt động",
  ACQUIRED: "Đã thu hút",
  MARKET_FAILED: "Thị trường không phù hợp",
  PROJECT_CANCELLED: "Dự án bị hủy",
  SHUT_DOWN: "Đã ngừng hoạt động",
};

export const INDUSTRY_LABELS_VI: Record<string, string> = {
  SaaS: "SaaS",
  Technology: "Công nghệ",
  Finance: "Tài chính",
  Healthcare: "Y tế",
  Manufacturing: "Sản xuất",
  Retail: "Bán lẻ",
  Logistics: "Hậu cần",
  Energy: "Năng lượng",
  Consulting: "Tư vấn",
  Education: "Giáo dục",
  Telecommunications: "Viễn thông",
  "Real Estate": "Bất động sản",
  Media: "Truyền thông",
  Hospitality: "Khách sạn & Du lịch",
  Transportation: "Vận tải",
  Agriculture: "Nông nghiệp",
  Other: "Khác",
};

export const EXPORT_COLUMN_LABELS_VI: Record<
  (typeof EXPORT_COLUMNS)[number]["key"],
  string
> = {
  ownerName: "Người phụ trách",
  firstName: "Tên",
  lastName: "Họ",
  company: "Công ty",
  title: "Chức danh",
  email: "Email",
  secondaryEmail: "Email phụ",
  phone: "Điện thoại",
  mobile: "Di động",
  fax: "Fax",
  website: "Website",
  leadSource: "Nguồn khách hàng",
  leadStatus: "Trạng thái",
  industry: "Ngành nghề",
  noOfEmployees: "Số nhân viên",
  annualRevenue: "Doanh thu hằng năm",
  rating: "Đánh giá",
  emailOptOut: "Từ chối nhận email",
  skypeId: "Skype ID",
  twitter: "Twitter",
  country: "Quốc gia / Khu vực",
  building: "Căn hộ / Số nhà / Tòa nhà",
  street: "Địa chỉ đường phố",
  city: "Thành phố",
  state: "Tỉnh / Bang",
  zipCode: "Mã bưu chính",
  coordinates: "Tọa độ",
  description: "Mô tả",
  createdAt: "Ngày tạo",
};

export function getLocalizedLeadStatusOptions(
  locale: LocaleCode,
): { value: LeadStatus; label: string }[] {
  if (locale !== "vi") return LEAD_STATUS_OPTIONS;
  return LEAD_STATUS_OPTIONS.map((item) => ({
    value: item.value,
    label: LEAD_STATUS_LABELS_VI[item.value] ?? item.label,
  }));
}

export function getLocalizedLeadSourceOptions(
  locale: LocaleCode,
): { value: LeadSource; label: string }[] {
  if (locale !== "vi") return LEAD_SOURCE_OPTIONS;
  return LEAD_SOURCE_OPTIONS.map((item) => ({
    value: item.value,
    label: LEAD_SOURCE_LABELS_VI[item.value] ?? item.label,
  }));
}

export function getLocalizedLeadRatingOptions(
  locale: LocaleCode,
): { value: LeadRating; label: string }[] {
  if (locale !== "vi") return LEAD_RATING_OPTIONS;
  return LEAD_RATING_OPTIONS.map((item) => ({
    value: item.value,
    label: LEAD_RATING_LABELS_VI[item.value] ?? item.label,
  }));
}

export function getLocalizedIndustryOptions(
  locale: LocaleCode,
): { value: string; label: string }[] {
  return INDUSTRY_OPTIONS.map((industry) => ({
    value: industry,
    label:
      locale === "vi" ? (INDUSTRY_LABELS_VI[industry] ?? industry) : industry,
  }));
}

export function getLocalizedExportColumns(locale: LocaleCode) {
  return EXPORT_COLUMNS.map((col) => ({
    key: col.key,
    label:
      locale === "vi" ? (EXPORT_COLUMN_LABELS_VI[col.key] ?? col.label) : col.label,
  }));
}

export function getIndustryLabel(
  industry: string | null,
  locale: LocaleCode = "en",
): string {
  if (!industry) return "—";
  return locale === "vi" ? (INDUSTRY_LABELS_VI[industry] ?? industry) : industry;
}

export function getStatusLabel(
  status: LeadStatus,
  locale: LocaleCode = "en",
): string {
  if (locale === "vi") {
    return LEAD_STATUS_LABELS_VI[status] ?? status;
  }
  return (
    LEAD_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? status
  );
}

export function getSourceLabel(
  source: LeadSource | null,
  locale: LocaleCode = "en",
): string {
  if (!source) return "—";
  if (locale === "vi") {
    return LEAD_SOURCE_LABELS_VI[source] ?? source;
  }
  return (
    LEAD_SOURCE_OPTIONS.find((item) => item.value === source)?.label ?? source
  );
}

export function getRatingLabel(
  rating: LeadRating | null,
  locale: LocaleCode = "en",
): string {
  if (!rating) return "—";
  if (locale === "vi") {
    return LEAD_RATING_LABELS_VI[rating] ?? rating;
  }
  return (
    LEAD_RATING_OPTIONS.find((item) => item.value === rating)?.label ?? rating
  );
}

export const STATUS_BADGE_CLASSES: Record<LeadStatus, string> = {
  NEW: "bg-blue-50 text-blue-700 border-blue-200",
  ATTEMPTED_TO_CONTACT: "bg-amber-50 text-amber-800 border-amber-200",
  CONTACT_IN_FUTURE: "bg-indigo-50 text-indigo-700 border-indigo-200",
  CONTACTED: "bg-sky-50 text-sky-700 border-sky-200",
  PRE_QUALIFIED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  NOT_CONTACTED: "bg-slate-100 text-slate-700 border-slate-200",
  NOT_QUALIFIED: "bg-orange-50 text-orange-800 border-orange-200",
  LOST_LEAD: "bg-rose-50 text-rose-700 border-rose-200",
  JUNK_LEAD: "bg-red-50 text-red-700 border-red-200",
};

export const RATING_BADGE_CLASSES: Record<LeadRating, string> = {
  HOT: "bg-rose-50 text-rose-700 border-rose-200",
  WARM: "bg-amber-50 text-amber-800 border-amber-200",
  COLD: "bg-sky-50 text-sky-700 border-sky-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ACQUIRED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  MARKET_FAILED: "bg-slate-100 text-slate-700 border-slate-200",
  PROJECT_CANCELLED: "bg-slate-100 text-slate-700 border-slate-200",
  SHUT_DOWN: "bg-slate-100 text-slate-700 border-slate-200",
};

export function formatCurrency(
  value: number | null,
  currency = "USD",
): string {
  if (value === null || Number.isNaN(value)) return "—";
  const normalized = (currency || "USD").toUpperCase();
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: normalized,
    minimumFractionDigits: normalized === "VND" || normalized === "JPY" ? 0 : 2,
    maximumFractionDigits: normalized === "VND" || normalized === "JPY" ? 0 : 2,
  });
  return formatter.format(value);
}

export function countActiveFilters(filters: LeadFilters): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.leadStatus.length > 0) count += 1;
  if (filters.leadSource.length > 0) count += 1;
  if (filters.rating.length > 0) count += 1;
  if (filters.industry.trim()) count += 1;
  if (filters.ownerId) count += 1;
  if (filters.country.trim()) count += 1;
  if (filters.city.trim()) count += 1;
  if (filters.emailOptOut !== "") count += 1;
  if (filters.minRevenue.trim() || filters.maxRevenue.trim()) count += 1;
  return count;
}
