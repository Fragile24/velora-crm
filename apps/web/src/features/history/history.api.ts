import { apiFetch } from "@/lib/api-client";
import type {
  HistoryEntityType,
  HistoryListResponse,
} from "./history.types";

export function listRecordHistory(
  entityType: HistoryEntityType,
  entityId: string,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<HistoryListResponse> {
  const params = new URLSearchParams({ entityType, entityId });
  return apiFetch<HistoryListResponse>(`/api/history?${params.toString()}`, {
    tenantSlug,
    signal,
  });
}
