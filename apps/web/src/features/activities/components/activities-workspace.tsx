"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIcon,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { toast } from "@ui-sdk/react/toast";
import {
  ChevronDownIcon,
  DownloadIcon,
  FilterIcon,
  PencilLineIcon,
  PlusIcon,
  PrinterIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BulkActionBar,
  BulkActionButton,
  BulkActionGroup,
  BulkActionLink,
  BulkActionSeparator,
} from "@/components/crm/bulk-action-bar";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import type { SortOrder } from "@/components/crm/data-table";
import { PaginationBar } from "@/components/crm/pagination-bar";
import { invalidateApiCache, peekApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  buildActivitySearchParams,
  deleteActivity,
  listAccountOptions,
  listActivities,
  massDeleteActivities,
  serializeActivityFilters,
} from "../activities.api";
import {
  countActiveFilters,
  EMPTY_ACTIVITY_FILTERS,
  getLocalizedActivityModuleConfig,
} from "../activities.constants";
import type {
  AccountOption,
  ActivityFilters,
  ActivityModuleType,
  ActivityQueryState,
  ActivityRecord,
  BulkActivityTarget,
} from "../activities.types";
import { ActivitiesFilterPanel } from "./activities-filter-panel";
import { ActivitiesTable } from "./activities-table";

const ExportActivitiesDialog = dynamic(
  () =>
    import("./export-activities-dialog").then((m) => m.ExportActivitiesDialog),
  { ssr: false },
);
const MassUpdateDialog = dynamic(
  () => import("./mass-update-dialog").then((m) => m.MassUpdateDialog),
  { ssr: false },
);

interface ActivitiesWorkspaceProps {
  moduleType: ActivityModuleType;
}

export function ActivitiesWorkspace({ moduleType }: ActivitiesWorkspaceProps) {
  const { tenantSlug, members, can, hasFeature } = useTenant();
  const canCreate = can("activities:create");
  const canUpdate = can("activities:update");
  const canDelete = can("activities:delete");
  const canBulk = can("activities:bulk") && hasFeature("bulkActions");
  const canBulkUpdate = canBulk && canUpdate;
  const canBulkDelete = canBulk && canDelete;
  const canExport = can("activities:export") && hasFeature("dataExport");
  const hasActionsMenu = canBulkUpdate || canExport || canBulkDelete;
  const { t, tr, locale } = useI18n();
  const config = useMemo(
    () => getLocalizedActivityModuleConfig(moduleType, locale),
    [moduleType, locale],
  );
  const [showFilters, setShowFilters] = useState(true);
  const [filters, setFilters] = useState<ActivityFilters>(
    EMPTY_ACTIVITY_FILTERS,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const initialCached = useMemo(
    () =>
      peekApiCache<{ items: ActivityRecord[]; meta: { total: number } }>(
        `/api${config.basePath}?${buildActivitySearchParams(moduleType, {
          filters: EMPTY_ACTIVITY_FILTERS,
          page: 1,
          pageSize: 25,
          sortBy: "createdAt",
          sortOrder: "desc",
        }).toString()}`,
        tenantSlug,
      ),
    [config.basePath, moduleType, tenantSlug],
  );

  const [activities, setActivities] = useState<ActivityRecord[]>(
    () => initialCached?.items ?? [],
  );
  const [total, setTotal] = useState(() => initialCached?.meta.total ?? 0);
  const [loading, setLoading] = useState(() => !initialCached);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [accountOptions, setAccountOptions] = useState<AccountOption[]>([]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectAllMatching, setSelectAllMatching] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ActivityRecord | null>(null);
  const [massDeleteOpen, setMassDeleteOpen] = useState(false);
  const [massUpdateOpen, setMassUpdateOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const queryState = useMemo<ActivityQueryState>(
    () => ({ filters, page, pageSize, sortBy, sortOrder }),
    [filters, page, pageSize, sortBy, sortOrder],
  );

  const triggerRefresh = useCallback(() => {
    invalidateApiCache([`/api${config.basePath}`]);
    setRefreshTick((tick) => tick + 1);
  }, [config.basePath]);

  const lastSearchRef = useRef(filters.search);

  useEffect(() => {
    const controller = new AbortController();
    listAccountOptions(tenantSlug, controller.signal)
      .then(setAccountOptions)
      .catch(() => {
        // Keep the workspace usable when the account directory is offline.
      });
    return () => controller.abort();
  }, [tenantSlug]);

  useEffect(() => {
    const controller = new AbortController();
    const searchChanged = lastSearchRef.current !== filters.search;
    lastSearchRef.current = filters.search;

    const run = () => {
      listActivities(moduleType, queryState, tenantSlug, controller.signal)
        .then((response) => {
          const targetPage = Math.max(1, response.meta.pageCount);
          if (queryState.page > targetPage) {
            setPage(targetPage);
            return;
          }
          setActivities(response.items);
          setTotal(response.meta.total);
          setFetchError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          setFetchError(
            err instanceof Error ? err.message : "__load_records_failed__",
          );
          setLoading(false);
        });
    };

    if (!searchChanged) {
      run();
      return () => controller.abort();
    }

    const timer = window.setTimeout(run, 140);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters.search, moduleType, queryState, tenantSlug, refreshTick]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectAllMatching(false);
  }, []);

  const handleFiltersChange = (next: ActivityFilters) => {
    setFilters(next);
    setPage(1);
    setLoading(true);
    clearSelection();
  };

  const handleResetFilters = () => {
    setFilters(EMPTY_ACTIVITY_FILTERS);
    setPage(1);
    setLoading(true);
    clearSelection();
  };

  const handleSortChange = (nextSortBy: string) => {
    if (nextSortBy === sortBy) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(nextSortBy);
      setSortOrder("asc");
    }
    setPage(1);
    setLoading(true);
  };

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
    setLoading(true);
    clearSelection();
  };

  const handleSelectedIdsChange = (ids: string[]) => {
    setSelectedIds(ids);
    if (selectAllMatching) {
      setSelectAllMatching(false);
    }
  };

  const activeFilterCount = countActiveFilters(filters);
  const selectedCount = selectAllMatching ? total : selectedIds.length;
  const hasSelection = selectedCount > 0;

  const bulkTarget = useMemo<BulkActivityTarget>(
    () =>
      selectAllMatching
        ? {
            selectAllMatching: true,
            filters: serializeActivityFilters(moduleType, filters),
          }
        : { ids: selectedIds },
    [filters, moduleType, selectAllMatching, selectedIds],
  );

  const printHref = useMemo(() => {
    const params = buildActivitySearchParams(moduleType, {
      ...queryState,
      page: 1,
      pageSize: 100,
    });
    if (selectedIds.length > 0 && !selectAllMatching) {
      params.set("ids", selectedIds.join(","));
    }
    return `${config.basePath}/print?${params.toString()}`;
  }, [config.basePath, moduleType, queryState, selectedIds, selectAllMatching]);

  const handleSingleDelete = async () => {
    if (!deleteTarget) return;
    await deleteActivity(moduleType, deleteTarget.id, tenantSlug);
    toast.success(
      tr(
        `Deleted ${deleteTarget.subject}`,
        `Đã xóa ${deleteTarget.subject}`,
      ),
    );
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    setDeleteTarget(null);
    triggerRefresh();
  };

  const handleMassDelete = async () => {
    const result = await massDeleteActivities(
      moduleType,
      bulkTarget,
      tenantSlug,
    );
    toast.success(
      tr(
        `Deleted ${result.deletedCount} ${config.plural.toLowerCase()}`,
        `Đã xóa ${result.deletedCount} ${config.plural.toLowerCase()}`,
      ),
    );
    clearSelection();
    triggerRefresh();
  };

  return (
    <div className="flex w-full flex-1 flex-col gap-4 px-4 py-5 sm:px-6 lg:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {config.plural}
          </h1>
          <p className="text-sm text-slate-500">{config.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setShowFilters((value) => !value)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <FilterIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>{tr("Filters", "Bộ lọc")}</span>
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-700">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>

          {canExport ? (
            <>
              <Button
                onClick={() => setExportOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <DownloadIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <span>{tr("Export", "Xuất dữ liệu")}</span>
              </Button>

              <Button
                render={<Link href={printHref} />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <PrinterIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <span>{tr("Print View", "Bản in")}</span>
              </Button>
            </>
          ) : null}

          {hasActionsMenu ? (
            <Menu>
              <MenuTrigger className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <span>{tr("Actions", "Thao tác")}</span>
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </MenuTrigger>
              <MenuContent
                align="end"
                sideOffset={4}
                className="min-w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
              >
                {canBulkUpdate ? (
                  <MenuItem
                    disabled={!hasSelection}
                    onSelect={() => setMassUpdateOpen(true)}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-disabled:opacity-45 data-highlighted:bg-slate-100"
                  >
                    <MenuItemIcon>
                      <PencilLineIcon className="h-4 w-4" aria-hidden="true" />
                    </MenuItemIcon>
                    {tr("Mass Update", "Cập nhật hàng loạt")}
                  </MenuItem>
                ) : null}
                {canExport ? (
                  <>
                    <MenuItem
                      onSelect={() => setExportOpen(true)}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      <MenuItemIcon>
                        <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                      </MenuItemIcon>
                      {tr(
                        `Export ${config.plural}`,
                        `Xuất ${config.plural.toLowerCase()}`,
                      )}
                    </MenuItem>
                    <MenuItem
                      render={<Link href={printHref} />}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      <MenuItemIcon>
                        <PrinterIcon className="h-4 w-4" aria-hidden="true" />
                      </MenuItemIcon>
                      {tr("Print View", "Bản in")}
                    </MenuItem>
                  </>
                ) : null}
                {canBulkDelete && (canBulkUpdate || canExport) ? (
                  <MenuSeparator className="my-1 h-px bg-slate-100" />
                ) : null}
                {canBulkDelete ? (
                  <MenuItem
                    destructive
                    disabled={!hasSelection}
                    onSelect={() => setMassDeleteOpen(true)}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-disabled:opacity-45 data-highlighted:bg-red-50"
                  >
                    <MenuItemIcon>
                      <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                    </MenuItemIcon>
                    {tr("Mass Delete", "Xóa hàng loạt")}
                  </MenuItem>
                ) : null}
              </MenuContent>
            </Menu>
          ) : null}

          <Button
            onClick={() => {
              setLoading(true);
              triggerRefresh();
            }}
            aria-label={tr(
              `Refresh ${config.plural.toLowerCase()}`,
              `Làm mới danh sách ${config.plural.toLowerCase()}`,
            )}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          >
            <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
          </Button>

          {canCreate ? (
            <Button
              render={<Link href={`${config.basePath}/new`} />}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              <PlusIcon className="h-4 w-4" aria-hidden="true" />
              <span>
                {tr(
                  `Create ${config.singular}`,
                  `Tạo ${config.singular.toLowerCase()}`,
                )}
              </span>
            </Button>
          ) : null}
        </div>
      </div>

      {fetchError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {fetchError === "__load_records_failed__"
            ? tr("Failed to load records", "Không thể tải dữ liệu")
            : fetchError}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {showFilters ? (
          <ActivitiesFilterPanel
            moduleType={moduleType}
            filters={filters}
            members={members}
            accountOptions={accountOptions}
            onChange={handleFiltersChange}
            onReset={handleResetFilters}
          />
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <ActivitiesTable
            moduleType={moduleType}
            activities={activities}
            selectedIds={
              selectAllMatching
                ? activities.map((activity) => activity.id)
                : selectedIds
            }
            onSelectedIdsChange={handleSelectedIdsChange}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
            onRequestDelete={setDeleteTarget}
            canCreate={canCreate}
            canUpdate={canUpdate}
            canDelete={canDelete}
            loading={loading}
            onResetFilters={
              activeFilterCount > 0 ? handleResetFilters : undefined
            }
            topBar={
              hasActionsMenu ? (
                <BulkActionBar
                  selectedCount={selectedIds.length}
                  selectedOnPageCount={
                    selectAllMatching
                      ? activities.length
                      : activities.filter((item) => selectedIds.includes(item.id)).length
                  }
                  pageCount={activities.length}
                  totalMatching={total}
                  selectAllMatching={selectAllMatching}
                  onSelectAllMatching={setSelectAllMatching}
                  onClearSelection={clearSelection}
                  entityLabel={config.plural.toLowerCase()}
                >
                  {canBulkUpdate ? (
                    <BulkActionGroup label={t("bulk.group.primary")}>
                      <BulkActionButton
                        onClick={() => setMassUpdateOpen(true)}
                        icon={<PencilLineIcon className="h-3.5 w-3.5" />}
                      >
                        {t("bulk.action.update")}
                      </BulkActionButton>
                    </BulkActionGroup>
                  ) : null}
                  {canBulkUpdate && (canExport || canBulkDelete) ? (
                    <BulkActionSeparator />
                  ) : null}
                  {canExport ? (
                    <BulkActionGroup label={t("bulk.group.output")}>
                      <BulkActionButton
                        onClick={() => setExportOpen(true)}
                        icon={<DownloadIcon className="h-3.5 w-3.5" />}
                      >
                        {t("bulk.action.export")}
                      </BulkActionButton>
                      <BulkActionLink
                        href={printHref}
                        icon={<PrinterIcon className="h-3.5 w-3.5" />}
                      >
                        {t("bulk.action.print")}
                      </BulkActionLink>
                    </BulkActionGroup>
                  ) : null}
                  {canExport && canBulkDelete ? <BulkActionSeparator /> : null}
                  {canBulkDelete ? (
                    <BulkActionGroup label={t("bulk.group.danger")}>
                      <BulkActionButton
                        variant="danger"
                        onClick={() => setMassDeleteOpen(true)}
                        icon={<Trash2Icon className="h-3.5 w-3.5" />}
                      >
                        {t("bulk.action.delete")}
                      </BulkActionButton>
                    </BulkActionGroup>
                  ) : null}
                </BulkActionBar>
              ) : undefined
            }
          />

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              setLoading(true);
            }}
            onPageSizeChange={handlePageSizeChange}
            entityLabel={config.plural.toLowerCase()}
          />
        </div>
      </div>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget
            ? tr(
                `Delete ${deleteTarget.subject}?`,
                `Xóa ${deleteTarget.subject}?`,
              )
            : tr(
                `Delete ${config.singular}?`,
                `Xóa ${config.singular.toLowerCase()}?`,
              )
        }
        description={tr(
          `This permanently removes the ${config.singular.toLowerCase()} from this workspace.`,
          `Thao tác này sẽ xóa vĩnh viễn ${config.singular.toLowerCase()} khỏi không gian làm việc này.`,
        )}
        confirmLabel={tr(
          `Delete ${config.singular}`,
          `Xóa ${config.singular.toLowerCase()}`,
        )}
        onConfirm={handleSingleDelete}
      />

      <ConfirmDeleteDialog
        open={massDeleteOpen}
        onOpenChange={setMassDeleteOpen}
        title={tr(
          `Delete ${selectedCount} selected ${config.plural.toLowerCase()}?`,
          `Xóa ${selectedCount} ${config.plural.toLowerCase()} đã chọn?`,
        )}
        description={tr(
          `This permanently deletes all selected ${config.plural.toLowerCase()} from this workspace.`,
          `Thao tác này sẽ xóa vĩnh viễn tất cả ${config.plural.toLowerCase()} đã chọn khỏi không gian làm việc này.`,
        )}
        confirmLabel={tr(
          `Delete ${selectedCount} ${config.singular}${
            selectedCount === 1 ? "" : "s"
          }`,
          `Xóa ${selectedCount} ${config.singular.toLowerCase()}`,
        )}
        onConfirm={handleMassDelete}
      />

      {massUpdateOpen ? (
        <MassUpdateDialog
          moduleType={moduleType}
          open={massUpdateOpen}
          onOpenChange={setMassUpdateOpen}
          target={bulkTarget}
          targetCount={selectedCount}
          tenantSlug={tenantSlug}
          members={members}
          onSuccess={() => {
            clearSelection();
            triggerRefresh();
          }}
        />
      ) : null}

      {exportOpen ? (
        <ExportActivitiesDialog
          moduleType={moduleType}
          open={exportOpen}
          onOpenChange={setExportOpen}
          selectedIds={selectedIds}
          selectAllMatching={selectAllMatching}
          totalMatching={total}
          filters={filters}
          sortBy={sortBy}
          sortOrder={sortOrder}
          tenantSlug={tenantSlug}
        />
      ) : null}
    </div>
  );
}
