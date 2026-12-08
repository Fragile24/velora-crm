import type { SortOrder } from "@/components/crm/data-table";
import { apiDownload, apiFetch } from "@/lib/api-client";
import type {
  BulkLeadTarget,
  LeadFilters,
  LeadFormValues,
  LeadQueryState,
  LeadRecord,
  MassEmailResponse,
  MassUpdateField,
  PaginatedLeadsResponse,
} from "./leads.types";

export function serializeLeadFilters(
  filters: LeadFilters,
): Record<string, string | string[] | boolean | number | undefined> {
  return {
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.leadStatus.length > 0 ? { leadStatus: filters.leadStatus } : {}),
    ...(filters.leadSource.length > 0 ? { leadSource: filters.leadSource } : {}),
    ...(filters.rating.length > 0 ? { rating: filters.rating } : {}),
    ...(filters.industry.trim() ? { industry: filters.industry.trim() } : {}),
    ...(filters.ownerId ? { ownerId: filters.ownerId } : {}),
    ...(filters.country.trim() ? { country: filters.country.trim() } : {}),
    ...(filters.city.trim() ? { city: filters.city.trim() } : {}),
    ...(filters.emailOptOut !== "" ? { emailOptOut: filters.emailOptOut } : {}),
    ...(filters.minRevenue.trim() ? { minRevenue: filters.minRevenue.trim() } : {}),
    ...(filters.maxRevenue.trim() ? { maxRevenue: filters.maxRevenue.trim() } : {}),
  };
}

export function buildLeadSearchParams(state: LeadQueryState): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("pageSize", String(state.pageSize));
  params.set("sortBy", state.sortBy);
  params.set("sortOrder", state.sortOrder);

  const f = state.filters;
  if (f.search.trim()) params.set("search", f.search.trim());
  if (f.leadStatus.length > 0) params.set("leadStatus", f.leadStatus.join(","));
  if (f.leadSource.length > 0) params.set("leadSource", f.leadSource.join(","));
  if (f.rating.length > 0) params.set("rating", f.rating.join(","));
  if (f.industry.trim()) params.set("industry", f.industry.trim());
  if (f.ownerId) params.set("ownerId", f.ownerId);
  if (f.country.trim()) params.set("country", f.country.trim());
  if (f.city.trim()) params.set("city", f.city.trim());
  if (f.emailOptOut !== "") params.set("emailOptOut", f.emailOptOut);
  if (f.minRevenue.trim()) params.set("minRevenue", f.minRevenue.trim());
  if (f.maxRevenue.trim()) params.set("maxRevenue", f.maxRevenue.trim());

  return params;
}

function mapFormToApiBody(values: LeadFormValues) {
  return {
    ownerId: values.ownerId || null,
    firstName: values.firstName.trim() || null,
    lastName: values.lastName.trim(),
    company: values.company.trim(),
    avatarUrl: values.avatarUrl.trim() || null,
    title: values.title.trim() || null,
    email: values.email.trim() || null,
    secondaryEmail: values.secondaryEmail.trim() || null,
    phone: values.phone.trim() || null,
    mobile: values.mobile.trim() || null,
    fax: values.fax.trim() || null,
    website: values.website.trim() || null,
    leadSource: values.leadSource || null,
    leadStatus: values.leadStatus,
    industry: values.industry.trim() || null,
    noOfEmployees: values.noOfEmployees,
    annualRevenue: values.annualRevenue,
    rating: values.rating || null,
    emailOptOut: values.emailOptOut,
    skypeId: values.skypeId.trim() || null,
    twitter: values.twitter.trim() || null,
    country: values.country.trim() || null,
    building: values.building.trim() || null,
    street: values.street.trim() || null,
    city: values.city.trim() || null,
    state: values.state.trim() || null,
    zipCode: values.zipCode.trim() || null,
    coordinates: values.coordinates.trim() || null,
    description: values.description.trim() || null,
  };
}

export function listLeads(
  state: LeadQueryState,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<PaginatedLeadsResponse> {
  const query = buildLeadSearchParams(state).toString();
  return apiFetch<PaginatedLeadsResponse>(`/api/leads?${query}`, {
    tenantSlug,
    signal,
  });
}

export function getLead(id: string, tenantSlug: string): Promise<LeadRecord> {
  return apiFetch<LeadRecord>(`/api/leads/${id}`, { tenantSlug });
}

export function createLead(
  values: LeadFormValues,
  tenantSlug: string,
): Promise<LeadRecord> {
  return apiFetch<LeadRecord>("/api/leads", {
    method: "POST",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function updateLead(
  id: string,
  values: LeadFormValues,
  tenantSlug: string,
): Promise<LeadRecord> {
  return apiFetch<LeadRecord>(`/api/leads/${id}`, {
    method: "PATCH",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function deleteLead(
  id: string,
  tenantSlug: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(`/api/leads/${id}`, {
    method: "DELETE",
    tenantSlug,
  });
}

export function massUpdateLeads(
  payload: BulkLeadTarget & {
    field: MassUpdateField;
    value: string | boolean | null;
  },
  tenantSlug: string,
): Promise<{ updatedCount: number }> {
  return apiFetch<{ updatedCount: number }>("/api/leads/mass-update", {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function massDeleteLeads(
  target: BulkLeadTarget,
  tenantSlug: string,
): Promise<{ deletedCount: number }> {
  return apiFetch<{ deletedCount: number }>("/api/leads/mass-delete", {
    method: "POST",
    tenantSlug,
    body: target,
  });
}

export function sendMassEmail(
  payload: BulkLeadTarget & { subject: string; body: string },
  tenantSlug: string,
): Promise<MassEmailResponse> {
  return apiFetch<MassEmailResponse>("/api/leads/mass-email", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

export function exportLeads(
  payload: BulkLeadTarget & {
    format: "csv" | "json";
    columns: string[];
    sortBy: string;
    sortOrder: SortOrder;
  },
  tenantSlug: string,
) {
  return apiDownload(
    "/api/leads/export",
    payload,
    tenantSlug,
    `velora-leads.${payload.format}`,
  );
}
