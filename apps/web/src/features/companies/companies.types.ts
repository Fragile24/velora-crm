import type { SortOrder } from "@/components/crm/data-table";

export type CompanyType =
  | "PROSPECT"
  | "CUSTOMER"
  | "PARTNER"
  | "RESELLER"
  | "VENDOR"
  | "OTHER";

export interface CompanyOwner {
  id: string;
  name: string;
  email: string;
}

export interface CompanyRecord {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: CompanyOwner | null;
  name: string;
  domain: string | null;
  type: CompanyType;
  industry: string | null;
  email: string | null;
  phone: string | null;
  fax: string | null;
  website: string | null;
  noOfEmployees: number | null;
  annualRevenue: number | null;
  country: string | null;
  building: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  coordinates: string | null;
  description: string | null;
  contactCount: number;
  dealCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyFormValues {
  ownerId: string;
  name: string;
  domain: string;
  type: CompanyType;
  industry: string;
  email: string;
  phone: string;
  fax: string;
  website: string;
  noOfEmployees: number | null;
  annualRevenue: number | null;
  country: string;
  building: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  coordinates: string;
  description: string;
}

export interface CompanyFilters {
  search: string;
  type: CompanyType[];
  ownerId: string;
  industry: string;
  country: string;
  city: string;
  minRevenue: string;
  maxRevenue: string;
}

export interface CompanyQueryState {
  filters: CompanyFilters;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
}

export interface PaginatedCompaniesResponse {
  items: CompanyRecord[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    pageCount: number;
  };
}

export interface BulkCompanyTarget {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export type MassUpdateField =
  | "type"
  | "ownerId"
  | "industry"
  | "country"
  | "city"
  | "state";
