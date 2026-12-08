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

export function getAccountTypeLabel(type: AccountType): string {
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

const revenueFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatAccountRevenue(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "—";
  return revenueFormatter.format(value);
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
