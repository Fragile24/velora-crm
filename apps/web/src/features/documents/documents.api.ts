import {
  apiFetch,
  apiFileDownload,
  apiUpload,
} from "@/lib/api-client";
import type {
  DocumentEntityType,
  DocumentListResponse,
  DocumentQueryState,
  DocumentRecord,
} from "./documents.types";

export function buildDocumentSearchParams(
  state: DocumentQueryState,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("pageSize", String(state.pageSize));
  params.set("sortBy", state.sortBy);
  params.set("sortOrder", state.sortOrder);

  if (state.search.trim()) params.set("search", state.search.trim());
  if (state.entityType) params.set("entityType", state.entityType);
  if (state.entityId) params.set("entityId", state.entityId);

  return params;
}

export function listDocuments(
  state: DocumentQueryState,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<DocumentListResponse> {
  const query = buildDocumentSearchParams(state).toString();
  return apiFetch<DocumentListResponse>(`/api/documents?${query}`, {
    tenantSlug,
    signal,
  });
}

export function uploadDocument(
  input: {
    entityType: DocumentEntityType;
    entityId: string;
    file: File;
  },
  tenantSlug: string,
): Promise<DocumentRecord> {
  const formData = new FormData();
  formData.set("entityType", input.entityType);
  formData.set("entityId", input.entityId);
  formData.set("file", input.file);

  return apiUpload<DocumentRecord>("/api/documents", formData, {
    tenantSlug,
  });
}

export function deleteDocument(
  id: string,
  tenantSlug: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(`/api/documents/${id}`, {
    method: "DELETE",
    tenantSlug,
  });
}

export function downloadDocument(
  document: DocumentRecord,
  tenantSlug: string,
): Promise<{ filename: string }> {
  return apiFileDownload(
    `/api/documents/${document.id}/download`,
    tenantSlug,
    document.name,
  );
}
