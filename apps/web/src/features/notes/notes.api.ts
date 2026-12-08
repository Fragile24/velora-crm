import { apiFetch } from "@/lib/api-client";
import type {
  NoteEntityType,
  NoteListResponse,
  NoteRecord,
} from "./notes.types";

export function listNotes(
  entityType: NoteEntityType,
  entityId: string,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<NoteListResponse> {
  const params = new URLSearchParams({ entityType, entityId });
  return apiFetch<NoteListResponse>(`/api/notes?${params.toString()}`, {
    tenantSlug,
    signal,
  });
}

export function createNote(
  input: { entityType: NoteEntityType; entityId: string; bodyHtml: string },
  tenantSlug: string,
): Promise<NoteRecord> {
  return apiFetch<NoteRecord>("/api/notes", {
    method: "POST",
    tenantSlug,
    body: input,
  });
}

export function updateNote(
  id: string,
  bodyHtml: string,
  tenantSlug: string,
): Promise<NoteRecord> {
  return apiFetch<NoteRecord>(`/api/notes/${id}`, {
    method: "PATCH",
    tenantSlug,
    body: { bodyHtml },
  });
}

export function deleteNote(
  id: string,
  tenantSlug: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(`/api/notes/${id}`, {
    method: "DELETE",
    tenantSlug,
  });
}
