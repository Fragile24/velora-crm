import type { SortOrder } from "@/components/crm/data-table";

export type DealStage =
  | "LEAD"
  | "QUALIFIED"
  | "PROPOSAL"
  | "NEGOTIATION"
  | "WON"
  | "LOST";

export interface DealOwner {
  id: string;
  name: string;
  email: string;
}

export interface DealAccount {
  id: string;
  name: string;
}

export interface DealContact {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  title: string | null;
}

export interface DealRecord {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: DealOwner | null;
  accountId: string | null;
  account: DealAccount | null;
  accountName: string | null;
  contactId: string | null;
  contact: DealContact | null;
  contactName: string | null;
  title: string;
  valueCents: number;
  value: number;
  currency: string;
  stage: DealStage;
  expectedCloseAt: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DealFormValues {
  ownerId: string;
  accountId: string;
  contactId: string;
  title: string;
  value: number | null;
  currency: string;
  stage: DealStage;
  expectedCloseAt: string;
  description: string;
}

export interface DealFilters {
  search: string;
  stage: DealStage[];
  ownerId: string;
  accountId: string;
  minValue: string;
  maxValue: string;
  expectedCloseFrom: string;
  expectedCloseTo: string;
}

export interface DealQueryState {
  filters: DealFilters;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
}

export interface PaginatedDealsResponse {
  items: DealRecord[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    pageCount: number;
  };
}

export interface BulkDealTarget {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export type MassUpdateField =
  | "stage"
  | "ownerId"
  | "expectedCloseAt"
  | "currency";

export interface AccountOption {
  id: string;
  name: string;
}

export interface ContactOption {
  id: string;
  fullName: string;
  accountId: string | null;
  accountName: string | null;
  email: string;
}
