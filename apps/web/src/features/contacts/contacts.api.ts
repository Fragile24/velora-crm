import type { SortOrder } from "@/components/crm/data-table";
import { apiDownload, apiFetch } from "@/lib/api-client";
import type {
  BulkContactTarget,
  AccountOption,
  ContactFilters,
  ContactFormValues,
  ContactQueryState,
  ContactRecord,
  MassEmailResponse,
  MassUpdateField,
  PaginatedContactsResponse,
} from "./contacts.types";

export function serializeContactFilters(
  filters: ContactFilters,
): Record<string, string | string[] | boolean | number | undefined> {
  return {
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.status.length > 0 ? { status: filters.status } : {}),
    ...(filters.ownerId ? { ownerId: filters.ownerId } : {}),
    ...(filters.department.trim()
      ? { department: filters.department.trim() }
      : {}),
    ...(filters.country.trim() ? { country: filters.country.trim() } : {}),
    ...(filters.city.trim() ? { city: filters.city.trim() } : {}),
    ...(filters.emailOptOut !== "" ? { emailOptOut: filters.emailOptOut } : {}),
  };
}

export function buildContactSearchParams(
  state: ContactQueryState,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("pageSize", String(state.pageSize));
  params.set("sortBy", state.sortBy);
  params.set("sortOrder", state.sortOrder);

  const f = state.filters;
  if (f.search.trim()) params.set("search", f.search.trim());
  if (f.status.length > 0) params.set("status", f.status.join(","));
  if (f.ownerId) params.set("ownerId", f.ownerId);
  if (f.department.trim()) params.set("department", f.department.trim());
  if (f.country.trim()) params.set("country", f.country.trim());
  if (f.city.trim()) params.set("city", f.city.trim());
  if (f.emailOptOut !== "") params.set("emailOptOut", f.emailOptOut);

  return params;
}

function mapFormToApiBody(values: ContactFormValues) {
  return {
    ownerId: values.ownerId || null,
    accountId: values.accountId || null,
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    avatarUrl: values.avatarUrl.trim() || null,
    email: values.email.trim(),
    secondaryEmail: values.secondaryEmail.trim() || null,
    phone: values.phone.trim() || null,
    mobile: values.mobile.trim() || null,
    fax: values.fax.trim() || null,
    website: values.website.trim() || null,
    title: values.title.trim() || null,
    department: values.department.trim() || null,
    status: values.status,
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

export function listContacts(
  state: ContactQueryState,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<PaginatedContactsResponse> {
  const query = buildContactSearchParams(state).toString();
  return apiFetch<PaginatedContactsResponse>(`/api/contacts?${query}`, {
    tenantSlug,
    signal,
  });
}

export function getContact(
  id: string,
  tenantSlug: string,
): Promise<ContactRecord> {
  return apiFetch<ContactRecord>(`/api/contacts/${id}`, { tenantSlug });
}

export function createContact(
  values: ContactFormValues,
  tenantSlug: string,
): Promise<ContactRecord> {
  return apiFetch<ContactRecord>("/api/contacts", {
    method: "POST",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function updateContact(
  id: string,
  values: ContactFormValues,
  tenantSlug: string,
): Promise<ContactRecord> {
  return apiFetch<ContactRecord>(`/api/contacts/${id}`, {
    method: "PATCH",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function deleteContact(
  id: string,
  tenantSlug: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(`/api/contacts/${id}`, {
    method: "DELETE",
    tenantSlug,
  });
}

export function massUpdateContacts(
  payload: BulkContactTarget & {
    field: MassUpdateField;
    value: string | boolean | null;
  },
  tenantSlug: string,
): Promise<{ updatedCount: number }> {
  return apiFetch<{ updatedCount: number }>("/api/contacts/mass-update", {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function massDeleteContacts(
  target: BulkContactTarget,
  tenantSlug: string,
): Promise<{ deletedCount: number }> {
  return apiFetch<{ deletedCount: number }>("/api/contacts/mass-delete", {
    method: "POST",
    tenantSlug,
    body: target,
  });
}

export function sendMassEmail(
  payload: BulkContactTarget & { subject: string; body: string },
  tenantSlug: string,
): Promise<MassEmailResponse> {
  return apiFetch<MassEmailResponse>("/api/contacts/mass-email", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

export function exportContacts(
  payload: BulkContactTarget & {
    format: "csv" | "json";
    columns: string[];
    sortBy: string;
    sortOrder: SortOrder;
  },
  tenantSlug: string,
) {
  return apiDownload(
    "/api/contacts/export",
    payload,
    tenantSlug,
    `velora-contacts.${payload.format}`,
  );
}

export function listAccountOptions(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<AccountOption[]> {
  return apiFetch<{ items: AccountOption[] }>(
    "/api/accounts?page=1&pageSize=100&sortBy=name&sortOrder=asc",
    { tenantSlug, signal },
  ).then((response) => response.items);
}
