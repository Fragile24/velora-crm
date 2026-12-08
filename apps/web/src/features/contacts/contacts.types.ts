import type { SortOrder } from "@/components/crm/data-table";

export type ContactStatus = "LEAD" | "ACTIVE" | "INACTIVE";

export interface ContactOwner {
  id: string;
  name: string;
  email: string;
}

export interface ContactAccount {
  id: string;
  name: string;
}

export interface ContactRecord {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: ContactOwner | null;
  accountId: string | null;
  account: ContactAccount | null;
  accountName: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl: string | null;
  email: string;
  secondaryEmail: string | null;
  phone: string | null;
  mobile: string | null;
  fax: string | null;
  website: string | null;
  title: string | null;
  department: string | null;
  status: ContactStatus;
  emailOptOut: boolean;
  skypeId: string | null;
  twitter: string | null;
  country: string | null;
  building: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  coordinates: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContactFormValues {
  ownerId: string;
  accountId: string;
  firstName: string;
  lastName: string;
  avatarUrl: string;
  email: string;
  secondaryEmail: string;
  phone: string;
  mobile: string;
  fax: string;
  website: string;
  title: string;
  department: string;
  status: ContactStatus;
  emailOptOut: boolean;
  skypeId: string;
  twitter: string;
  country: string;
  building: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  coordinates: string;
  description: string;
}

export interface ContactFilters {
  search: string;
  status: ContactStatus[];
  ownerId: string;
  department: string;
  country: string;
  city: string;
  emailOptOut: "" | "true" | "false";
}

export interface ContactQueryState {
  filters: ContactFilters;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
}

export interface PaginatedContactsResponse {
  items: ContactRecord[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    pageCount: number;
  };
}

export interface BulkContactTarget {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export type MassUpdateField =
  | "status"
  | "ownerId"
  | "emailOptOut"
  | "department"
  | "country"
  | "city"
  | "state";

export interface MassEmailResponse {
  logId: string;
  recipientCount: number;
  skippedOptOutCount: number;
  skippedNoEmailCount: number;
  subject: string;
  sentAt: string;
}

export interface AccountOption {
  id: string;
  name: string;
}
