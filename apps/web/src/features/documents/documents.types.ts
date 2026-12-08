export type DocumentEntityType =
  | "LEAD"
  | "ACCOUNT"
  | "CONTACT"
  | "DEAL"
  | "CAMPAIGN"
  | "ACTIVITY";

export interface DocumentUploader {
  id: string;
  name: string;
  email: string;
}

export interface DocumentRecord {
  id: string;
  entityType: DocumentEntityType;
  entityId: string;
  entityName: string | null;
  name: string;
  mimeType: string;
  sizeBytes: number;
  uploadedById: string | null;
  uploadedBy: DocumentUploader | null;
  createdAt: string;
}

export interface DocumentListResponse {
  items: DocumentRecord[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    pageCount: number;
  };
}

export interface DocumentQueryState {
  search: string;
  entityType: DocumentEntityType | "";
  entityId?: string;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
}
