import type { SortOrder } from "@/components/crm/data-table";
import { apiDownload, apiFetch } from "@/lib/api-client";
import type {
  BulkCampaignTarget,
  CampaignFilters,
  CampaignFormValues,
  CampaignMassUpdateField,
  CampaignQueryState,
  CampaignRecord,
  PaginatedCampaignsResponse,
} from "./campaigns.types";

export function serializeCampaignFilters(
  filters: CampaignFilters,
): Record<string, string | string[] | boolean | number | undefined> {
  return {
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.type.length > 0 ? { type: filters.type } : {}),
    ...(filters.status.length > 0 ? { status: filters.status } : {}),
    ...(filters.ownerId ? { ownerId: filters.ownerId } : {}),
    ...(filters.startFrom.trim() ? { startFrom: filters.startFrom.trim() } : {}),
    ...(filters.startTo.trim() ? { startTo: filters.startTo.trim() } : {}),
    ...(filters.minBudget.trim() ? { minBudget: filters.minBudget.trim() } : {}),
    ...(filters.maxBudget.trim() ? { maxBudget: filters.maxBudget.trim() } : {}),
  };
}

export function buildCampaignSearchParams(
  state: CampaignQueryState,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("pageSize", String(state.pageSize));
  params.set("sortBy", state.sortBy);
  params.set("sortOrder", state.sortOrder);

  const serialized = serializeCampaignFilters(state.filters);
  for (const [key, value] of Object.entries(serialized)) {
    if (value === undefined) continue;
    params.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  return params;
}

function mapFormToApiBody(values: CampaignFormValues) {
  return {
    ownerId: values.ownerId || null,
    name: values.name.trim(),
    type: values.type,
    status: values.status,
    startDate: values.startDate || null,
    endDate: values.endDate || null,
    budget: values.budget,
    expectedRevenue: values.expectedRevenue,
    description: values.description.trim() || null,
  };
}

export function listCampaigns(
  state: CampaignQueryState,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<PaginatedCampaignsResponse> {
  const query = buildCampaignSearchParams(state).toString();
  return apiFetch<PaginatedCampaignsResponse>(`/api/campaigns?${query}`, {
    tenantSlug,
    signal,
  });
}

export function getCampaign(
  id: string,
  tenantSlug: string,
): Promise<CampaignRecord> {
  return apiFetch<CampaignRecord>(`/api/campaigns/${id}`, { tenantSlug });
}

export function createCampaign(
  values: CampaignFormValues,
  tenantSlug: string,
): Promise<CampaignRecord> {
  return apiFetch<CampaignRecord>("/api/campaigns", {
    method: "POST",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function updateCampaign(
  id: string,
  values: CampaignFormValues,
  tenantSlug: string,
): Promise<CampaignRecord> {
  return apiFetch<CampaignRecord>(`/api/campaigns/${id}`, {
    method: "PATCH",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function deleteCampaign(
  id: string,
  tenantSlug: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(`/api/campaigns/${id}`, {
    method: "DELETE",
    tenantSlug,
  });
}

export function massUpdateCampaigns(
  payload: BulkCampaignTarget & {
    field: CampaignMassUpdateField;
    value: string | null;
  },
  tenantSlug: string,
): Promise<{ updatedCount: number }> {
  return apiFetch<{ updatedCount: number }>("/api/campaigns/mass-update", {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function massDeleteCampaigns(
  target: BulkCampaignTarget,
  tenantSlug: string,
): Promise<{ deletedCount: number }> {
  return apiFetch<{ deletedCount: number }>("/api/campaigns/mass-delete", {
    method: "POST",
    tenantSlug,
    body: target,
  });
}

export function exportCampaigns(
  payload: BulkCampaignTarget & {
    format: "csv" | "json";
    columns: string[];
    sortBy: string;
    sortOrder: SortOrder;
  },
  tenantSlug: string,
) {
  return apiDownload(
    "/api/campaigns/export",
    payload,
    tenantSlug,
    `velora-campaigns.${payload.format}`,
  );
}
