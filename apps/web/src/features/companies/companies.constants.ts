import type {
  CompanyFilters,
  CompanyFormValues,
  CompanyRecord,
  CompanyType,
} from "./companies.types";

export const COMPANY_TYPE_OPTIONS: { value: CompanyType; label: string }[] = [
  { value: "PROSPECT", label: "Prospect" },
  { value: "CUSTOMER", label: "Customer" },
  { value: "PARTNER", label: "Partner" },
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
  { key: "ownerName", label: "Company Owner" },
  { key: "name", label: "Company Name" },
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

export const EMPTY_COMPANY_FILTERS: CompanyFilters = {
  search: "",
  type: [],
  ownerId: "",
  industry: "",
  country: "",
  city: "",
  minRevenue: "",
  maxRevenue: "",
};

export const EMPTY_COMPANY_FORM: CompanyFormValues = {
  ownerId: "",
  name: "",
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

export function companyToFormValues(company: CompanyRecord): CompanyFormValues {
  return {
    ownerId: company.ownerId ?? "",
    name: company.name,
    domain: company.domain ?? "",
    type: company.type,
    industry: company.industry ?? "",
    email: company.email ?? "",
    phone: company.phone ?? "",
    fax: company.fax ?? "",
    website: company.website ?? "",
    noOfEmployees: company.noOfEmployees,
    annualRevenue: company.annualRevenue,
    country: company.country ?? "",
    building: company.building ?? "",
    street: company.street ?? "",
    city: company.city ?? "",
    state: company.state ?? "",
    zipCode: company.zipCode ?? "",
    coordinates: company.coordinates ?? "",
    description: company.description ?? "",
  };
}

export function getCompanyTypeLabel(type: CompanyType): string {
  return (
    COMPANY_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type
  );
}

export const TYPE_BADGE_CLASSES: Record<CompanyType, string> = {
  PROSPECT: "bg-blue-50 text-blue-700 border-blue-200",
  CUSTOMER: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PARTNER: "bg-indigo-50 text-indigo-700 border-indigo-200",
  RESELLER: "bg-amber-50 text-amber-800 border-amber-200",
  VENDOR: "bg-slate-100 text-slate-700 border-slate-200",
  OTHER: "bg-slate-100 text-slate-700 border-slate-200",
};

const revenueFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatCompanyRevenue(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "—";
  return revenueFormatter.format(value);
}

export function countActiveFilters(filters: CompanyFilters): number {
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
