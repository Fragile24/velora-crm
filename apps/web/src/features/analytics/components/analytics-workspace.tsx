"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { toast } from "@ui-sdk/react/toast";
import {
  CalendarRangeIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  MoreHorizontalIcon,
  PlusIcon,
  PrinterIcon,
  RefreshCwIcon,
  Settings2Icon,
  StarIcon,
  Trash2Icon,
  UserIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { PlanUpgradeNotice } from "@/components/crm/plan-upgrade-notice";
import { fetchOrganizationRoles } from "@/features/organization/organization.api";
import type { OrganizationRole } from "@/features/organization/organization.types";
import { invalidateApiCache, peekApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  addDashboardWidget,
  cloneAnalyticsDashboard,
  createAnalyticsDashboard,
  deleteAnalyticsDashboard,
  deleteDashboardWidget,
  exportAnalyticsDashboard,
  fetchAnalyticsCatalog,
  fetchAnalyticsDashboard,
  listAnalyticsDashboards,
  reorderDashboardWidgets,
  toggleDashboardStar,
  updateAnalyticsDashboard,
  updateDashboardWidget,
} from "../analytics.api";
import type {
  AnalyticsCatalog,
  AnalyticsDashboardDetail,
  AnalyticsDashboardSummary,
  AnalyticsDateRange,
  AnalyticsFilterState,
  AnalyticsWidgetRecord,
  CreateDashboardPayload,
  CreateWidgetPayload,
} from "../analytics.types";
import { DashboardSidebar } from "./dashboard-sidebar";
import { WidgetCard } from "./widget-card";

const ComponentBuilderDialog = dynamic(
  () =>
    import("./component-builder-dialog").then((m) => m.ComponentBuilderDialog),
  { ssr: false },
);
const CreateDashboardDialog = dynamic(
  () =>
    import("./create-dashboard-dialog").then((m) => m.CreateDashboardDialog),
  { ssr: false },
);

const DEFAULT_DATE_RANGES: { value: AnalyticsDateRange; label: string }[] = [
  { value: "ALL_TIME", label: "All Time" },
  { value: "THIS_MONTH", label: "This Month" },
  { value: "LAST_30_DAYS", label: "Last 30 Days" },
  { value: "THIS_QUARTER", label: "This Quarter" },
  { value: "LAST_90_DAYS", label: "Last 90 Days" },
  { value: "THIS_YEAR", label: "This Year" },
];

const DATE_RANGE_LABELS_VI: Record<AnalyticsDateRange, string> = {
  ALL_TIME: "Toàn thời gian",
  THIS_MONTH: "Tháng này",
  LAST_30_DAYS: "30 ngày qua",
  THIS_QUARTER: "Quý này",
  LAST_90_DAYS: "90 ngày qua",
  THIS_YEAR: "Năm nay",
};

export function AnalyticsWorkspace() {
  const { tr, locale } = useI18n();
  const searchParams = useSearchParams();
  const initialSlugParam = searchParams.get("dashboard");
  const { tenantSlug, members, currentActor, can, hasFeature } = useTenant();

  const canManage = can("analytics:manage");
  const customDashboardsEnabled = hasFeature("customDashboards");
  const dataExportEnabled = hasFeature("dataExport");
  const canEditDashboards = canManage && customDashboardsEnabled;
  const isOwnerOrAdmin =
    currentActor?.baseRole === "OWNER" || currentActor?.baseRole === "ADMIN";

  const initialDashboards = useMemo(
    () =>
      peekApiCache<AnalyticsDashboardSummary[]>(
        "/api/analytics/dashboards",
        tenantSlug,
      ) ?? [],
    [tenantSlug],
  );
  const initialCatalog = useMemo(
    () =>
      peekApiCache<AnalyticsCatalog>("/api/analytics/catalog", tenantSlug) ??
      null,
    [tenantSlug],
  );

  const [catalog, setCatalog] = useState<AnalyticsCatalog | null>(
    () => initialCatalog,
  );
  const [roles, setRoles] = useState<OrganizationRole[]>([]);
  const [dashboards, setDashboards] = useState<AnalyticsDashboardSummary[]>(
    () => initialDashboards,
  );
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (initialSlugParam) {
      const bySlug = initialDashboards.find(
        (d) => d.slug === initialSlugParam || d.id === initialSlugParam,
      );
      if (bySlug) return bySlug.id;
    }
    return (
      initialDashboards.find((d) => d.isDefault)?.id ??
      initialDashboards[0]?.id ??
      null
    );
  });
  const [activeDashboard, setActiveDashboard] =
    useState<AnalyticsDashboardDetail | null>(() =>
      selectedId
        ? (peekApiCache<AnalyticsDashboardDetail>(
            `/api/analytics/dashboards/${selectedId}`,
            tenantSlug,
          ) ?? null)
        : null,
    );
  const canEditCurrentDashboard = Boolean(
    canEditDashboards &&
      activeDashboard &&
      (isOwnerOrAdmin ||
        (!activeDashboard.isSystem &&
          activeDashboard.createdById === currentActor?.userId)),
  );
  const [filters, setFilters] = useState<AnalyticsFilterState>({
    dateRange: "ALL_TIME",
    ownerId: "__all__",
  });
  const [loadingList, setLoadingList] = useState(
    () => initialDashboards.length === 0,
  );
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [dashboardDialogOpen, setDashboardDialogOpen] = useState(false);
  const [editingDashboard, setEditingDashboard] =
    useState<AnalyticsDashboardSummary | null>(null);
  const [widgetDialogOpen, setWidgetDialogOpen] = useState(false);
  const [editingWidget, setEditingWidget] =
    useState<AnalyticsWidgetRecord | null>(null);
  const [deleteDashboardOpen, setDeleteDashboardOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listAnalyticsDashboards(tenantSlug, controller.signal),
      fetchAnalyticsCatalog(tenantSlug, controller.signal),
      fetchOrganizationRoles(tenantSlug)
        .then((res) => res.roles)
        .catch(() => [] as OrganizationRole[]),
    ])
      .then(([list, cat, orgRoles]) => {
        setDashboards(list);
        setCatalog(cat);
        setRoles(orgRoles);
        setError(null);
        setSelectedId((prev) => {
          if (initialSlugParam) {
            const bySlug = list.find(
              (d) => d.slug === initialSlugParam || d.id === initialSlugParam,
            );
            if (bySlug) return bySlug.id;
          }
          if (prev && list.some((d) => d.id === prev)) return prev;
          return list.find((d) => d.isDefault)?.id ?? list[0]?.id ?? null;
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "__load_analytics__");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingList(false);
      });

    return () => controller.abort();
  }, [tenantSlug, currentActor?.userId, initialSlugParam]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    fetchAnalyticsDashboard(selectedId, filters, tenantSlug, controller.signal)
      .then((detail) => {
        setActiveDashboard(detail);
        setError(null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "__load_dashboard__");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetail(false);
      });
    return () => controller.abort();
  }, [selectedId, filters, tenantSlug, currentActor?.userId, refreshTick]);

  const selectDashboard = useCallback((id: string) => {
    setLoadingDetail(true);
    setSelectedId(id);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("dashboard", id);
      window.history.replaceState(null, "", url);
    }
  }, []);

  const syncSummary = useCallback((detail: AnalyticsDashboardDetail) => {
    setActiveDashboard(detail);
    setDashboards((prev) => {
      const exists = prev.some((item) => item.id === detail.id);
      const summary: AnalyticsDashboardSummary = {
        id: detail.id,
        slug: detail.slug,
        name: detail.name,
        description: detail.description,
        isSystem: detail.isSystem,
        isDefault: detail.isDefault,
        visibility: detail.visibility,
        allowedRoleIds: detail.allowedRoleIds,
        starred: detail.starred,
        widgetCount: detail.widgets.length,
        createdById: detail.createdById,
        createdAt: detail.createdAt,
        updatedAt: detail.updatedAt,
      };
      return exists
        ? prev.map((item) => (item.id === detail.id ? summary : item))
        : [...prev, summary];
    });
  }, []);

  const handleToggleStar = async (id: string) => {
    try {
      const updated = await toggleDashboardStar(id, tenantSlug);
      setDashboards((prev) =>
        prev.map((d) => (d.id === id ? { ...d, starred: updated.starred } : d)),
      );
      setActiveDashboard((prev) =>
        prev && prev.id === id ? { ...prev, starred: updated.starred } : prev,
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to update star", "Không thể cập nhật gắn sao"),
      );
    }
  };

  const handleSaveDashboard = async (payload: CreateDashboardPayload) => {
    if (editingDashboard) {
      const updated = await updateAnalyticsDashboard(
        editingDashboard.id,
        payload,
        tenantSlug,
      );
      syncSummary(updated);
      setLoadingDetail(true);
      setRefreshTick((n) => n + 1);
      toast.success(
        locale === "vi"
          ? `Đã cập nhật bảng điều khiển "${updated.name}"`
          : `Updated dashboard "${updated.name}"`,
      );
    } else {
      const created = await createAnalyticsDashboard(payload, tenantSlug);
      syncSummary(created);
      setSelectedId(created.id);
      toast.success(
        locale === "vi"
          ? `Đã tạo bảng điều khiển "${created.name}"`
          : `Created dashboard "${created.name}"`,
      );
    }
  };

  const handleCloneDashboard = async () => {
    if (!activeDashboard) return;
    try {
      const cloned = await cloneAnalyticsDashboard(
        activeDashboard.id,
        tenantSlug,
      );
      syncSummary(cloned);
      setSelectedId(cloned.id);
      toast.success(
        locale === "vi"
          ? `Đã nhân bản thành "${cloned.name}"`
          : `Cloned to "${cloned.name}"`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to clone dashboard", "Không thể nhân bản bảng điều khiển"),
      );
    }
  };

  const handleDeleteDashboard = async () => {
    if (!activeDashboard) return;
    const deletedId = activeDashboard.id;
    await deleteAnalyticsDashboard(deletedId, tenantSlug);
    toast.success(
      locale === "vi"
        ? `Đã xóa bảng điều khiển "${activeDashboard.name}"`
        : `Deleted dashboard "${activeDashboard.name}"`,
    );
    const remaining = dashboards.filter((d) => d.id !== deletedId);
    setDashboards(remaining);
    const next = remaining.find((d) => d.isDefault) ?? remaining[0] ?? null;
    setSelectedId(next?.id ?? null);
    if (!next) setActiveDashboard(null);
  };

  const handleSaveWidget = async (payload: CreateWidgetPayload) => {
    if (!activeDashboard) return;
    if (editingWidget) {
      const updated = await updateDashboardWidget(
        activeDashboard.id,
        editingWidget.id,
        payload,
        filters,
        tenantSlug,
      );
      syncSummary(updated);
      toast.success(
        locale === "vi"
          ? `Đã cập nhật "${payload.title}"`
          : `Updated "${payload.title}"`,
      );
    } else {
      const updated = await addDashboardWidget(
        activeDashboard.id,
        payload,
        filters,
        tenantSlug,
      );
      syncSummary(updated);
      toast.success(
        locale === "vi"
          ? `Đã thêm "${payload.title}" vào bảng điều khiển`
          : `Added "${payload.title}" to dashboard`,
      );
    }
  };

  const handleResizeWidget = async (
    widget: AnalyticsWidgetRecord,
    colSpan: number,
  ) => {
    if (!activeDashboard) return;
    try {
      const updated = await updateDashboardWidget(
        activeDashboard.id,
        widget.id,
        { colSpan },
        filters,
        tenantSlug,
      );
      syncSummary(updated);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to resize", "Không thể thay đổi kích thước"),
      );
    }
  };

  const handleMoveWidget = async (
    widget: AnalyticsWidgetRecord,
    direction: -1 | 1,
  ) => {
    if (!activeDashboard) return;
    const ids = activeDashboard.widgets.map((w) => w.id);
    const idx = ids.indexOf(widget.id);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= ids.length) return;
    const reordered = [...ids];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(target, 0, moved);
    try {
      const updated = await reorderDashboardWidgets(
        activeDashboard.id,
        reordered,
        filters,
        tenantSlug,
      );
      syncSummary(updated);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to reorder", "Không thể sắp xếp lại"),
      );
    }
  };

  const handleDeleteWidget = async (widget: AnalyticsWidgetRecord) => {
    if (!activeDashboard) return;
    try {
      await deleteDashboardWidget(activeDashboard.id, widget.id, tenantSlug);
      const nextWidgets = activeDashboard.widgets.filter(
        (item) => item.id !== widget.id,
      );
      syncSummary({
        ...activeDashboard,
        widgetCount: nextWidgets.length,
        widgets: nextWidgets,
      });
      toast.success(
        locale === "vi"
          ? `Đã xóa "${widget.title}"`
          : `Removed "${widget.title}"`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to remove component", "Không thể xóa thành phần"),
      );
    }
  };

  const handleExport = async (format: "csv" | "json") => {
    if (!activeDashboard) return;
    try {
      const { filename } = await exportAnalyticsDashboard(
        activeDashboard.id,
        format,
        filters,
        tenantSlug,
      );
      toast.success(
        locale === "vi" ? `Đã xuất ${filename}` : `Exported ${filename}`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Export failed", "Xuất dữ liệu thất bại"),
      );
    }
  };

  const ownerOptions = useMemo(
    () => [
      { value: "__all__", label: tr("All Owners", "Tất cả người phụ trách") },
      ...members.map((m) => ({ value: m.userId, label: m.name })),
    ],
    [members, tr],
  );

  const dateRangeOptions = useMemo(
    () =>
      (catalog?.dateRanges ?? DEFAULT_DATE_RANGES).map((opt) => ({
        value: opt.value,
        label:
          locale === "vi"
            ? (DATE_RANGE_LABELS_VI[opt.value] ?? opt.label)
            : opt.label,
      })),
    [catalog, locale],
  );

  const resolvedError =
    error === "__load_analytics__"
      ? tr("Failed to load analytics", "Không thể tải dữ liệu phân tích")
      : error === "__load_dashboard__"
        ? tr("Failed to load dashboard", "Không thể tải bảng điều khiển")
        : error;

  return (
    <div className="flex w-full flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start lg:px-7">
      <DashboardSidebar
        dashboards={dashboards}
        activeDashboardId={selectedId}
        canManage={canManage && customDashboardsEnabled}
        onSelect={selectDashboard}
        onToggleStar={handleToggleStar}
        onCreateClick={() => {
          setEditingDashboard(null);
          setDashboardDialogOpen(true);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-5">
        {!customDashboardsEnabled ? (
          <PlanUpgradeNotice
            compact
            title={tr(
              "Custom analytics dashboards and exports",
              "Bảng điều khiển phân tích tùy chỉnh và xuất dữ liệu",
            )}
            description={tr(
              "Built-in dashboards are included on Starter. Upgrade to Growth to create custom dashboards and export reports.",
              "Các bảng điều khiển có sẵn đã bao gồm trong gói Starter. Nâng cấp lên gói Growth để tạo bảng điều khiển tùy chỉnh và xuất báo cáo.",
            )}
            requiredPlanName="Growth"
          />
        ) : null}
        {resolvedError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {resolvedError}
          </div>
        ) : null}
        {activeDashboard?.truncated ? (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {tr(
              "This workspace has more than 5,000 matching records per module. Charts use the newest 5,000 records.",
              "Không gian làm việc này có hơn 5.000 bản ghi khớp cho mỗi phân hệ. Biểu đồ đang dùng 5.000 bản ghi mới nhất.",
            )}
          </div>
        ) : null}

        {loadingList && !activeDashboard ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            {tr(
              "Loading analytics dashboards…",
              "Đang tải bảng điều khiển phân tích…",
            )}
          </div>
        ) : activeDashboard ? (
          <>
            <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                      {activeDashboard.name}
                    </h1>
                    <button
                      type="button"
                      onClick={() => handleToggleStar(activeDashboard.id)}
                      aria-label={
                        activeDashboard.starred
                          ? tr(
                              "Remove from starred dashboards",
                              "Bỏ khỏi bảng điều khiển đã gắn sao",
                            )
                          : tr("Star dashboard", "Gắn sao bảng điều khiển")
                      }
                      aria-pressed={activeDashboard.starred}
                      className="no-print inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-amber-500"
                    >
                      <StarIcon
                        className={`h-4 w-4 ${activeDashboard.starred ? "text-amber-500" : ""}`}
                        fill={activeDashboard.starred ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  {activeDashboard.description ? (
                    <p className="mt-1 text-sm text-slate-500">
                      {activeDashboard.description}
                    </p>
                  ) : null}
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  {canEditCurrentDashboard ? (
                    <Button
                      type="button"
                      onClick={() => {
                        setEditingWidget(null);
                        setWidgetDialogOpen(true);
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
                    >
                      <PlusIcon className="h-4 w-4" aria-hidden="true" />
                      <span>{tr("Add Component", "Thêm thành phần")}</span>
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    onClick={() => {
                      setLoadingDetail(true);
                      invalidateApiCache();
                      setRefreshTick((n) => n + 1);
                    }}
                    aria-label={tr(
                      "Refresh dashboard data",
                      "Làm mới dữ liệu bảng điều khiển",
                    )}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCwIcon
                      className={`h-4 w-4 ${loadingDetail ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">
                      {tr("Refresh", "Làm mới")}
                    </span>
                  </Button>

                  <Menu>
                    <MenuTrigger
                      aria-label={tr(
                        "Dashboard actions",
                        "Thao tác bảng điều khiển",
                      )}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    >
                      <MoreHorizontalIcon className="h-4 w-4" aria-hidden="true" />
                    </MenuTrigger>
                    <MenuContent
                      align="end"
                      sideOffset={4}
                      className="min-w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                    >
                      {canEditCurrentDashboard ? (
                        <MenuItem
                          onSelect={() => {
                            setEditingDashboard(activeDashboard);
                            setDashboardDialogOpen(true);
                          }}
                          className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                        >
                          <Settings2Icon className="h-4 w-4" aria-hidden="true" />
                          {tr("Dashboard Settings", "Cài đặt bảng điều khiển")}
                        </MenuItem>
                      ) : null}
                      {canEditDashboards ? (
                        <MenuItem
                          onSelect={() => void handleCloneDashboard()}
                          className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                        >
                          <CopyIcon className="h-4 w-4" aria-hidden="true" />
                          {tr("Clone Dashboard", "Nhân bản bảng điều khiển")}
                        </MenuItem>
                      ) : null}
                      {canEditDashboards ? (
                        <MenuSeparator className="my-1 h-px bg-slate-200" />
                      ) : null}
                      {dataExportEnabled ? (
                        <>
                          <MenuItem
                            onSelect={() => void handleExport("csv")}
                            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                          >
                            <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                            {tr("Export CSV", "Xuất CSV")}
                          </MenuItem>
                          <MenuItem
                            onSelect={() => void handleExport("json")}
                            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                          >
                            <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                            {tr("Export JSON", "Xuất JSON")}
                          </MenuItem>
                        </>
                      ) : null}
                      <MenuItem
                        onSelect={() => window.print()}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                      >
                        <PrinterIcon className="h-4 w-4" aria-hidden="true" />
                        {tr("Print Dashboard", "In bảng điều khiển")}
                      </MenuItem>
                      {canEditCurrentDashboard && !activeDashboard.isSystem ? (
                        <>
                          <MenuSeparator className="my-1 h-px bg-slate-200" />
                          <MenuItem
                            onSelect={() => setDeleteDashboardOpen(true)}
                            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
                          >
                            <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                            {tr("Delete Dashboard", "Xóa bảng điều khiển")}
                          </MenuItem>
                        </>
                      ) : null}
                    </MenuContent>
                  </Menu>
                </div>
              </div>

              {/* Global dashboard filters */}
              <div className="no-print flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
                <div className="flex items-center gap-2">
                  <CalendarRangeIcon
                    className="h-4 w-4 text-slate-500"
                    aria-hidden="true"
                  />
                  <Select
                    items={dateRangeOptions}
                    value={filters.dateRange}
                    onValueChange={(next) => {
                      if (typeof next === "string" && next) {
                        setLoadingDetail(true);
                        setFilters((prev) => ({
                          ...prev,
                          dateRange: next as AnalyticsDateRange,
                        }));
                      }
                    }}
                  >
                    <SelectTrigger
                      aria-label={tr(
                        "Date range filter",
                        "Bộ lọc khoảng thời gian",
                      )}
                      className="inline-flex h-9 min-w-40 items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
                    >
                      <SelectValue />
                      <ChevronDownIcon
                        className="h-3.5 w-3.5 text-slate-500"
                        aria-hidden="true"
                      />
                    </SelectTrigger>
                    <SelectContent className="min-w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                      {dateRangeOptions.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-slate-700 data-highlighted:bg-slate-100"
                        >
                          {opt.label}
                          <SelectItemIndicator>
                            <CheckIcon
                              className="h-3.5 w-3.5 text-blue-700"
                              aria-hidden="true"
                            />
                          </SelectItemIndicator>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <UserIcon
                    className="h-4 w-4 text-slate-500"
                    aria-hidden="true"
                  />
                  <Select
                    items={ownerOptions}
                    value={filters.ownerId}
                    onValueChange={(next) => {
                      if (typeof next === "string" && next) {
                        setLoadingDetail(true);
                        setFilters((prev) => ({ ...prev, ownerId: next }));
                      }
                    }}
                  >
                    <SelectTrigger
                      aria-label={tr("Owner filter", "Bộ lọc người phụ trách")}
                      className="inline-flex h-9 min-w-44 items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
                    >
                      <SelectValue />
                      <ChevronDownIcon
                        className="h-3.5 w-3.5 text-slate-500"
                        aria-hidden="true"
                      />
                    </SelectTrigger>
                    <SelectContent className="max-h-64 min-w-48 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                      {ownerOptions.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-slate-700 data-highlighted:bg-slate-100"
                        >
                          {opt.label}
                          <SelectItemIndicator>
                            <CheckIcon
                              className="h-3.5 w-3.5 text-blue-700"
                              aria-hidden="true"
                            />
                          </SelectItemIndicator>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {filters.dateRange !== "ALL_TIME" ||
                filters.ownerId !== "__all__" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLoadingDetail(true);
                      setFilters({ dateRange: "ALL_TIME", ownerId: "__all__" });
                    }}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    {tr("Reset Filters", "Đặt lại bộ lọc")}
                  </button>
                ) : null}
              </div>
            </header>

            {activeDashboard.widgets.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-12 text-center">
                <p className="text-base font-semibold text-slate-900">
                  {tr(
                    "This dashboard has no components yet",
                    "Bảng điều khiển này chưa có thành phần nào",
                  )}
                </p>
                <p className="max-w-md text-sm text-slate-500">
                  {tr(
                    "Add KPIs, charts, target meters, funnels, comparators, cohorts, or quadrants from your CRM records.",
                    "Thêm KPI, biểu đồ, thước đo mục tiêu, phễu, so sánh, phân tích nhóm hoặc bốn góc phần tư từ dữ liệu CRM của bạn.",
                  )}
                </p>
                {canEditCurrentDashboard ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setEditingWidget(null);
                      setWidgetDialogOpen(true);
                    }}
                    className="mt-2 inline-flex h-10 items-center gap-1.5 rounded-lg bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
                  >
                    <PlusIcon className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {tr("Add First Component", "Thêm thành phần đầu tiên")}
                    </span>
                  </Button>
                ) : null}
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-5 md:grid-cols-12 transition-opacity duration-150 ${
                  loadingDetail ? "opacity-65" : "opacity-100"
                }`}
              >
                {activeDashboard.widgets.map((widget, idx) => (
                  <WidgetCard
                    key={widget.id}
                    widget={widget}
                    canManage={canEditCurrentDashboard}
                    canMoveLeft={idx > 0}
                    canMoveRight={idx < activeDashboard.widgets.length - 1}
                    onEdit={(target) => {
                      setEditingWidget(target);
                      setWidgetDialogOpen(true);
                    }}
                    onResize={(target, span) => void handleResizeWidget(target, span)}
                    onMove={(target, dir) => void handleMoveWidget(target, dir)}
                    onDelete={(target) => void handleDeleteWidget(target)}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            {tr(
              "Select a dashboard or create a new one to get started.",
              "Chọn một bảng điều khiển hoặc tạo mới để bắt đầu.",
            )}
          </div>
        )}
      </div>

      {dashboardDialogOpen ? (
        <CreateDashboardDialog
          key={`dashboard-${editingDashboard?.id ?? "new"}`}
          open={dashboardDialogOpen}
          onOpenChange={setDashboardDialogOpen}
          editing={editingDashboard}
          roles={roles}
          onSubmit={handleSaveDashboard}
        />
      ) : null}

      {widgetDialogOpen ? (
        <ComponentBuilderDialog
          key={`widget-${editingWidget?.id ?? "new"}`}
          open={widgetDialogOpen}
          onOpenChange={setWidgetDialogOpen}
          catalog={catalog}
          editing={editingWidget}
          onSubmit={handleSaveWidget}
        />
      ) : null}

      {activeDashboard ? (
        <ConfirmDeleteDialog
          open={deleteDashboardOpen}
          onOpenChange={setDeleteDashboardOpen}
          title={
            locale === "vi"
              ? `Xóa "${activeDashboard.name}"?`
              : `Delete "${activeDashboard.name}"?`
          }
          description={tr(
            "This permanently removes this custom dashboard and all of its components.",
            "Thao tác này sẽ xóa vĩnh viễn bảng điều khiển tùy chỉnh này cùng toàn bộ thành phần bên trong.",
          )}
          confirmLabel={tr("Delete Dashboard", "Xóa bảng điều khiển")}
          onConfirm={handleDeleteDashboard}
        />
      ) : null}
    </div>
  );
}
