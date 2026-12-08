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

export function getStatusLabel(status: LeadStatus): string {
  return (
    LEAD_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? status
  );
}

export function getSourceLabel(source: LeadSource | null): string {
  if (!source) return "—";
  return (
    LEAD_SOURCE_OPTIONS.find((item) => item.value === source)?.label ?? source
  );
}

export function getRatingLabel(rating: LeadRating | null): string {
  if (!rating) return "—";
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

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "—";
  return currencyFormatter.format(value);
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
