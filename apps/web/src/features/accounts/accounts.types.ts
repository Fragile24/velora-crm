import type { SortOrder } from "@/components/crm/data-table";

export type AccountType =
  | "ANALYST"
  | "COMPETITOR"
  | "CUSTOMER"
  | "DISTRIBUTOR"
  | "INTEGRATOR"
  | "INVESTOR"
  | "PARTNER"
  | "PRESS"
  | "PROSPECT"
  | "RESELLER"
  | "VENDOR"
  | "OTHER";

export interface AccountOwner {
  id: string;
  name: string;
  email: string;
}

export interface AccountRecord {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: AccountOwner | null;
  name: string;
  avatarUrl: string | null;
  domain: string | null;
  type: AccountType;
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

export interface AccountFormValues {
  ownerId: string;
  name: string;
  avatarUrl: string;
  domain: string;
  type: AccountType;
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

export interface AccountFilters {
  search: string;
  type: AccountType[];
  ownerId: string;
  industry: string;
  country: string;
  city: string;
  minRevenue: string;
  maxRevenue: string;
}

export interface AccountQueryState {
  filters: AccountFilters;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
}

export interface PaginatedAccountsResponse {
  items: AccountRecord[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    pageCount: number;
  };
}

export interface BulkAccountTarget {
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
