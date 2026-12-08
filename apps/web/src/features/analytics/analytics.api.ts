import { apiDownload, apiFetch } from "@/lib/api-client";
import type {
  AnalyticsCatalog,
  AnalyticsDashboardDetail,
  AnalyticsDashboardSummary,
  AnalyticsFilterState,
  CreateDashboardPayload,
  CreateWidgetPayload,
  HomeAnalyticsData,
} from "./analytics.types";

function buildFilterQuery(filters?: Partial<AnalyticsFilterState>): string {
  const params = new URLSearchParams();
  if (filters?.dateRange && filters.dateRange !== "ALL_TIME") {
    params.set("dateRange", filters.dateRange);
  }
  if (filters?.ownerId && filters.ownerId !== "__all__") {
    params.set("ownerId", filters.ownerId);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function fetchHomeAnalytics(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<HomeAnalyticsData> {
  return apiFetch<HomeAnalyticsData>("/api/analytics/home", {
    tenantSlug,
    signal,
  });
}

export function fetchAnalyticsCatalog(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<AnalyticsCatalog> {
  return apiFetch<AnalyticsCatalog>("/api/analytics/catalog", {
    tenantSlug,
    signal,
  });
}

export function listAnalyticsDashboards(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<AnalyticsDashboardSummary[]> {
  return apiFetch<AnalyticsDashboardSummary[]>("/api/analytics/dashboards", {
    tenantSlug,
    signal,
  });
}

export function fetchAnalyticsDashboard(
  dashboardId: string,
  filters: AnalyticsFilterState,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<AnalyticsDashboardDetail> {
  const qs = buildFilterQuery(filters);
  return apiFetch<AnalyticsDashboardDetail>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}${qs}`,
    { tenantSlug, signal },
  );
}

export function createAnalyticsDashboard(
  payload: CreateDashboardPayload,
  tenantSlug: string,
): Promise<AnalyticsDashboardDetail> {
  return apiFetch<AnalyticsDashboardDetail>("/api/analytics/dashboards", {
    method: "POST",
    body: payload,
    tenantSlug,
  });
}

export function updateAnalyticsDashboard(
  dashboardId: string,
  payload: Partial<CreateDashboardPayload> & { isDefault?: boolean },
  tenantSlug: string,
): Promise<AnalyticsDashboardDetail> {
  return apiFetch<AnalyticsDashboardDetail>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}`,
    {
      method: "PATCH",
      body: payload,
      tenantSlug,
    },
  );
}

export function deleteAnalyticsDashboard(
  dashboardId: string,
  tenantSlug: string,
): Promise<void> {
  return apiFetch<void>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}`,
    {
      method: "DELETE",
      tenantSlug,
    },
  );
}

export function toggleDashboardStar(
  dashboardId: string,
  tenantSlug: string,
): Promise<AnalyticsDashboardSummary> {
  return apiFetch<AnalyticsDashboardSummary>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}/star`,
    {
      method: "POST",
      tenantSlug,
    },
  );
}

export function cloneAnalyticsDashboard(
  dashboardId: string,
  tenantSlug: string,
  name?: string,
): Promise<AnalyticsDashboardDetail> {
  return apiFetch<AnalyticsDashboardDetail>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}/clone`,
    {
      method: "POST",
      body: name ? { name } : {},
      tenantSlug,
    },
  );
}

export function addDashboardWidget(
  dashboardId: string,
  payload: CreateWidgetPayload,
  filters: AnalyticsFilterState,
  tenantSlug: string,
): Promise<AnalyticsDashboardDetail> {
  const qs = buildFilterQuery(filters);
  return apiFetch<AnalyticsDashboardDetail>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}/widgets${qs}`,
    {
      method: "POST",
      body: payload,
      tenantSlug,
    },
  );
}

export function updateDashboardWidget(
  dashboardId: string,
  widgetId: string,
  payload: Partial<CreateWidgetPayload>,
  filters: AnalyticsFilterState,
  tenantSlug: string,
): Promise<AnalyticsDashboardDetail> {
  const qs = buildFilterQuery(filters);
  return apiFetch<AnalyticsDashboardDetail>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}/widgets/${encodeURIComponent(widgetId)}${qs}`,
    {
      method: "PATCH",
      body: payload,
      tenantSlug,
    },
  );
}

export function deleteDashboardWidget(
  dashboardId: string,
  widgetId: string,
  tenantSlug: string,
): Promise<void> {
  return apiFetch<void>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}/widgets/${encodeURIComponent(widgetId)}`,
    {
      method: "DELETE",
      tenantSlug,
    },
  );
}

export function reorderDashboardWidgets(
  dashboardId: string,
  widgetIds: string[],
  filters: AnalyticsFilterState,
  tenantSlug: string,
): Promise<AnalyticsDashboardDetail> {
  const qs = buildFilterQuery(filters);
  return apiFetch<AnalyticsDashboardDetail>(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}/widgets/reorder${qs}`,
    {
      method: "PATCH",
      body: { widgetIds },
      tenantSlug,
    },
  );
}

export function exportAnalyticsDashboard(
  dashboardId: string,
  format: "csv" | "json",
  filters: AnalyticsFilterState,
  tenantSlug: string,
): Promise<{ filename: string }> {
  return apiDownload(
    `/api/analytics/dashboards/${encodeURIComponent(dashboardId)}/export`,
    {
      format,
      dateRange: filters.dateRange,
      ...(filters.ownerId && filters.ownerId !== "__all__"
        ? { ownerId: filters.ownerId }
        : {}),
    },
    tenantSlug,
    `dashboard-analytics.${format}`,
  );
}
