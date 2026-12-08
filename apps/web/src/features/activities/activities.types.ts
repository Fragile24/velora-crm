import type { SortOrder } from "@/components/crm/data-table";

export type ActivityModuleType = "TASK" | "MEETING" | "CALL";

export type ActivityPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type ActivityStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "WAITING"
  | "DEFERRED"
  | "CANCELLED";

export type CallDirection = "INBOUND" | "OUTBOUND";

export interface ActivityOwner {
  id: string;
  name: string;
  email: string;
}

export interface ActivityAccount {
  id: string;
  name: string;
}

export interface ActivityContact {
  id: string;
  fullName: string;
  email: string;
}

export interface ActivityDeal {
  id: string;
  title: string;
}

export interface ActivityRecord {
  id: string;
  tenantId: string;
  type: ActivityModuleType;
  subject: string;
  body: string | null;
  priority: ActivityPriority;
  status: ActivityStatus;
  ownerId: string | null;
  owner: ActivityOwner | null;
  accountId: string | null;
  account: ActivityAccount | null;
  accountName: string | null;
  contactId: string | null;
  contact: ActivityContact | null;
  contactName: string | null;
  dealId: string | null;
  deal: ActivityDeal | null;
  dealTitle: string | null;
  location: string | null;
  dueAt: string | null;
  startAt: string | null;
  endAt: string | null;
  durationMinutes: number | null;
  callDirection: CallDirection | null;
  callResult: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityFormValues {
  ownerId: string;
  accountId: string;
  contactId: string;
  dealId: string;
  subject: string;
  body: string;
  priority: ActivityPriority;
  status: ActivityStatus;
  location: string;
  dueAt: string;
  startAt: string;
  endAt: string;
  durationMinutes: number | null;
  callDirection: CallDirection | "";
  callResult: string;
}

export interface ActivityFilters {
  search: string;
  status: ActivityStatus[];
  priority: ActivityPriority[];
  ownerId: string;
  accountId: string;
  dateFrom: string;
  dateTo: string;
}

export interface ActivityQueryState {
  filters: ActivityFilters;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
}

export interface PaginatedActivitiesResponse {
  items: ActivityRecord[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    pageCount: number;
  };
}

export interface BulkActivityTarget {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export type ActivityMassUpdateField =
  | "status"
  | "priority"
  | "ownerId"
  | "dueAt"
  | "startAt"
  | "location"
  | "callResult";

export interface AccountOption {
  id: string;
  name: string;
}

export interface ContactOption {
  id: string;
  fullName: string;
  accountId: string | null;
  accountName: string | null;
}

export interface DealOption {
  id: string;
  title: string;
  accountId: string | null;
}
