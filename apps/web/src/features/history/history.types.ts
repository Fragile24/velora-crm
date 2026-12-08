export type HistoryEntityType =
  | "LEAD"
  | "ACCOUNT"
  | "CONTACT"
  | "DEAL"
  | "CAMPAIGN"
  | "ACTIVITY";

export type HistoryAction = "CREATED" | "UPDATED" | "DELETED";

export type HistoryChangeKind = "text" | "date" | "datetime";

export interface HistoryChange {
  field: string;
  label: string;
  kind: HistoryChangeKind;
  from: string | null;
  to: string | null;
}

export interface HistoryActor {
  id: string | null;
  name: string | null;
  email: string | null;
}

export interface HistoryEntry {
  id: string;
  entityType: HistoryEntityType;
  entityId: string;
  action: HistoryAction;
  actor: HistoryActor | null;
  changes: HistoryChange[];
  isBulk: boolean;
  createdAt: string;
}

export interface HistoryListResponse {
  items: HistoryEntry[];
  total: number;
}
