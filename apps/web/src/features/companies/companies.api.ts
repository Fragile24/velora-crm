import type { SortOrder } from "@/components/crm/data-table";
import { apiDownload, apiFetch } from "@/lib/api-client";
import type {
  BulkCompanyTarget,
  CompanyFilters,
  CompanyFormValues,
  CompanyQueryState,
  CompanyRecord,
  MassUpdateField,
  PaginatedCompaniesResponse,
} from "./companies.types";

export function serializeCompanyFilters(
  filters: CompanyFilters,
): Record<string, string | string[] | boolean | number | undefined> {
  return {
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.type.length > 0 ? { type: filters.type } : {}),
    ...(filters.ownerId ? { ownerId: filters.ownerId } : {}),
    ...(filters.industry.trim() ? { industry: filters.industry.trim() } : {}),
    ...(filters.country.trim() ? { country: filters.country.trim() } : {}),
    ...(filters.city.trim() ? { city: filters.city.trim() } : {}),
    ...(filters.minRevenue.trim()
      ? { minRevenue: filters.minRevenue.trim() }
      : {}),
    ...(filters.maxRevenue.trim()
      ? { maxRevenue: filters.maxRevenue.trim() }
      : {}),
  };
}

export function buildCompanySearchParams(
  state: CompanyQueryState,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("pageSize", String(state.pageSize));
  params.set("sortBy", state.sortBy);
  params.set("sortOrder", state.sortOrder);

  const f = state.filters;
  if (f.search.trim()) params.set("search", f.search.trim());
  if (f.type.length > 0) params.set("type", f.type.join(","));
  if (f.ownerId) params.set("ownerId", f.ownerId);
  if (f.industry.trim()) params.set("industry", f.industry.trim());
  if (f.country.trim()) params.set("country", f.country.trim());
  if (f.city.trim()) params.set("city", f.city.trim());
  if (f.minRevenue.trim()) params.set("minRevenue", f.minRevenue.trim());
  if (f.maxRevenue.trim()) params.set("maxRevenue", f.maxRevenue.trim());

  return params;
}

function mapFormToApiBody(values: CompanyFormValues) {
  return {
    ownerId: values.ownerId || null,
    name: values.name.trim(),
    domain: values.domain.trim() || null,
    type: values.type,
    industry: values.industry.trim() || null,
    email: values.email.trim() || null,
    phone: values.phone.trim() || null,
    fax: values.fax.trim() || null,
    website: values.website.trim() || null,
    noOfEmployees: values.noOfEmployees,
    annualRevenue: values.annualRevenue,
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

export function listCompanies(
  state: CompanyQueryState,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<PaginatedCompaniesResponse> {
  const query = buildCompanySearchParams(state).toString();
  return apiFetch<PaginatedCompaniesResponse>(`/api/companies?${query}`, {
    tenantSlug,
    signal,
  });
}

export function getCompany(
  id: string,
  tenantSlug: string,
): Promise<CompanyRecord> {
  return apiFetch<CompanyRecord>(`/api/companies/${id}`, { tenantSlug });
}

export function createCompany(
  values: CompanyFormValues,
  tenantSlug: string,
): Promise<CompanyRecord> {
  return apiFetch<CompanyRecord>("/api/companies", {
    method: "POST",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function updateCompany(
  id: string,
  values: CompanyFormValues,
  tenantSlug: string,
): Promise<CompanyRecord> {
  return apiFetch<CompanyRecord>(`/api/companies/${id}`, {
    method: "PATCH",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function deleteCompany(
  id: string,
  tenantSlug: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(`/api/companies/${id}`, {
    method: "DELETE",
    tenantSlug,
  });
}

export function massUpdateCompanies(
  payload: BulkCompanyTarget & {
    field: MassUpdateField;
    value: string | null;
  },
  tenantSlug: string,
): Promise<{ updatedCount: number }> {
  return apiFetch<{ updatedCount: number }>("/api/companies/mass-update", {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function massDeleteCompanies(
  target: BulkCompanyTarget,
  tenantSlug: string,
): Promise<{ deletedCount: number }> {
  return apiFetch<{ deletedCount: number }>("/api/companies/mass-delete", {
    method: "POST",
    tenantSlug,
    body: target,
  });
}

export function exportCompanies(
  payload: BulkCompanyTarget & {
    format: "csv" | "json";
    columns: string[];
    sortBy: string;
    sortOrder: SortOrder;
  },
  tenantSlug: string,
) {
  return apiDownload(
    "/api/companies/export",
    payload,
    tenantSlug,
    `velora-companies.${payload.format}`,
  );
}
