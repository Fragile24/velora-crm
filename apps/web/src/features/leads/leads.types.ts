import type { SortOrder } from "@/components/crm/data-table";

export type LeadSource =
  | "ADVERTISEMENT"
  | "COLD_CALL"
  | "EMPLOYEE_REFERRAL"
  | "EXTERNAL_REFERRAL"
  | "ONLINE_STORE"
  | "PARTNER"
  | "PUBLIC_RELATIONS"
  | "SALES_EMAIL_ALIAS"
  | "SEMINAR_PARTNER"
  | "INTERNAL_SEMINAR"
  | "TRADE_SHOW"
  | "WEB_DOWNLOAD"
  | "WEB_RESEARCH"
  | "CHAT"
  | "WEBSITE"
  | "OTHER";

export type LeadStatus =
  | "NEW"
  | "ATTEMPTED_TO_CONTACT"
  | "CONTACT_IN_FUTURE"
  | "CONTACTED"
  | "JUNK_LEAD"
  | "LOST_LEAD"
  | "NOT_CONTACTED"
  | "PRE_QUALIFIED"
  | "NOT_QUALIFIED";

export type LeadRating =
  | "HOT"
  | "WARM"
  | "COLD"
  | "ACQUIRED"
  | "ACTIVE"
  | "MARKET_FAILED"
  | "PROJECT_CANCELLED"
  | "SHUT_DOWN";

export interface LeadOwner {
  id: string;
  name: string;
  email: string;
}

export interface LeadRecord {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: LeadOwner | null;
  firstName: string | null;
  lastName: string;
  fullName: string;
  company: string;
  avatarUrl: string | null;
  title: string | null;
  email: string | null;
  secondaryEmail: string | null;
  phone: string | null;
  mobile: string | null;
  fax: string | null;
  website: string | null;
  leadSource: LeadSource | null;
  leadStatus: LeadStatus;
  industry: string | null;
  noOfEmployees: number | null;
  annualRevenue: number | null;
  rating: LeadRating | null;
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

export interface LeadFormValues {
  ownerId: string;
  firstName: string;
  lastName: string;
  company: string;
  avatarUrl: string;
  title: string;
  email: string;
  secondaryEmail: string;
  phone: string;
  mobile: string;
  fax: string;
  website: string;
  leadSource: LeadSource | "";
  leadStatus: LeadStatus;
  industry: string;
  noOfEmployees: number | null;
  annualRevenue: number | null;
  rating: LeadRating | "";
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

export interface LeadFilters {
  search: string;
  leadStatus: LeadStatus[];
  leadSource: LeadSource[];
  rating: LeadRating[];
  industry: string;
  ownerId: string;
  country: string;
  city: string;
  emailOptOut: "" | "true" | "false";
  minRevenue: string;
  maxRevenue: string;
}

export interface LeadQueryState {
  filters: LeadFilters;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
}

export interface PaginatedLeadsResponse {
  items: LeadRecord[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    pageCount: number;
  };
}

export interface BulkLeadTarget {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export type MassUpdateField =
  | "leadStatus"
  | "leadSource"
  | "rating"
  | "industry"
  | "ownerId"
  | "emailOptOut"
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
