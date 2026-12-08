import type { SortOrder } from "@/components/crm/data-table";

export type CampaignType =
  | "EMAIL"
  | "SOCIAL"
  | "WEBINAR"
  | "EVENT"
  | "DIRECT_MAIL"
  | "TELEMARKETING"
  | "OTHER";

export type CampaignStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface CampaignOwner {
  id: string;
  name: string;
  email: string;
}

export interface CampaignRecord {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: CampaignOwner | null;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  startDate: string | null;
  endDate: string | null;
  budget: number | null;
  expectedRevenue: number | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignFormValues {
  ownerId: string;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  budget: number | null;
  expectedRevenue: number | null;
  description: string;
}

export interface CampaignFilters {
  search: string;
  type: CampaignType[];
  status: CampaignStatus[];
  ownerId: string;
  startFrom: string;
  startTo: string;
  minBudget: string;
  maxBudget: string;
}

export interface CampaignQueryState {
  filters: CampaignFilters;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
}

export interface PaginatedCampaignsResponse {
  items: CampaignRecord[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    pageCount: number;
  };
}

export interface BulkCampaignTarget {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export type CampaignMassUpdateField =
  | "status"
  | "type"
  | "ownerId"
  | "startDate"
  | "endDate";
