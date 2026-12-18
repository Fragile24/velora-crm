import { apiFetch } from "./api-client";

interface PaginatedResponse<T> {
  items: T[];
  meta: { pageCount: number };
}

export async function fetchPrintRecords<T>(input: {
  basePath: string;
  queryString: string;
  idsParam: string;
  tenantSlug: string;
  signal: AbortSignal;
}): Promise<T[]> {
  const ids = input.idsParam
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  if (ids.length > 0) {
    return Promise.all(
      ids.map((id) =>
        apiFetch<T>(`/api${input.basePath}/${encodeURIComponent(id)}`, {
          tenantSlug: input.tenantSlug,
          signal: input.signal,
        }),
      ),
    );
  }

  const params = new URLSearchParams(input.queryString);
  params.delete("ids");
  params.set("pageSize", "100");
  const records: T[] = [];
  let page = 1;
  let pageCount = 1;
  do {
    params.set("page", String(page));
    const response = await apiFetch<PaginatedResponse<T>>(
      `/api${input.basePath}?${params.toString()}`,
      { tenantSlug: input.tenantSlug, signal: input.signal },
    );
    records.push(...response.items);
    pageCount = response.meta.pageCount;
    page += 1;
  } while (page <= pageCount && page <= 100);
  return records;
}
