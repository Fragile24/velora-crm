export type NoteEntityType =
  | "LEAD"
  | "ACCOUNT"
  | "CONTACT"
  | "DEAL"
  | "CAMPAIGN"
  | "ACTIVITY";

export interface NoteAuthor {
  id: string;
  name: string;
  email: string;
}

export interface NoteRecord {
  id: string;
  entityType: NoteEntityType;
  entityId: string;
  bodyHtml: string;
  createdById: string | null;
  author: NoteAuthor | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteListResponse {
  items: NoteRecord[];
}
