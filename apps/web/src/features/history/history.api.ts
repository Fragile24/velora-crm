import { apiFetch } from "@/lib/api-client";
import type {
  HistoryEntityType,
  HistoryListResponse,
} from "./history.types";

export function buildRecordHistoryPath(
  entityType: HistoryEntityType,
  entityId: string,
): string {
  const params = new URLSearchParams({ entityType, entityId });
  return `/api/history?${params.toString()}`;
}

export function listRecordHistory(
  entityType: HistoryEntityType,
  entityId: string,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<HistoryListResponse> {
  return apiFetch<HistoryListResponse>(
    buildRecordHistoryPath(entityType, entityId),
    {
      tenantSlug,
      signal,
    },
  );
}
