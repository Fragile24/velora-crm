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
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BulkActionBar } from "@/components/crm/bulk-action-bar";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import type { SortOrder } from "@/components/crm/data-table";
import { PaginationBar } from "@/components/crm/pagination-bar";
import { invalidateApiCache } from "@/lib/api-client";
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
  ACTIVITY_MODULE_CONFIG,
  countActiveFilters,
  EMPTY_ACTIVITY_FILTERS,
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
import { ExportActivitiesDialog } from "./export-activities-dialog";
import { MassUpdateDialog } from "./mass-update-dialog";

interface ActivitiesWorkspaceProps {
  moduleType: ActivityModuleType;
}

export function ActivitiesWorkspace({ moduleType }: ActivitiesWorkspaceProps) {
  const config = ACTIVITY_MODULE_CONFIG[moduleType];
  const { tenantSlug, members } = useTenant();
  const [showFilters, setShowFilters] = useState(true);
  const [filters, setFilters] = useState<ActivityFilters>(
    EMPTY_ACTIVITY_FILTERS,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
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
    invalidateApiCache();
    setRefreshTick((tick) => tick + 1);
  }, []);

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
    // Debounce typing only; pagination, sorting, and filter clicks fetch now.
    const searchChanged = lastSearchRef.current !== filters.search;
    lastSearchRef.current = filters.search;
    const timer = window.setTimeout(() => {
      listActivities(moduleType, queryState, tenantSlug, controller.signal)
        .then((response) => {
          setActivities(response.items);
          setTotal(response.meta.total);
          setFetchError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          setFetchError(
            err instanceof Error ? err.message : "Failed to load records",
          );
          setLoading(false);
        });
    }, searchChanged ? 140 : 0);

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
    toast.success(`Deleted ${deleteTarget.subject}`);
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
      `Deleted ${result.deletedCount} ${config.plural.toLowerCase()}`,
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
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-700">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>

          <Button
            onClick={() => setExportOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <DownloadIcon
              className="h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <span>Export</span>
          </Button>

          <Button
            render={<Link href={printHref} />}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <PrinterIcon
              className="h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <span>Print View</span>
          </Button>

          <Menu>
            <MenuTrigger className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <span>Actions</span>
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
              <MenuItem
                disabled={!hasSelection}
                onSelect={() => setMassUpdateOpen(true)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-disabled:opacity-45 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <PencilLineIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                Mass Update
              </MenuItem>
              <MenuItem
                onSelect={() => setExportOpen(true)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                Export {config.plural}
              </MenuItem>
              <MenuItem
                render={<Link href={printHref} />}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <PrinterIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                Print View
              </MenuItem>
              <MenuSeparator className="my-1 h-px bg-slate-100" />
              <MenuItem
                destructive
                disabled={!hasSelection}
                onSelect={() => setMassDeleteOpen(true)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-disabled:opacity-45 data-highlighted:bg-red-50"
              >
                <MenuItemIcon>
                  <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                Mass Delete
              </MenuItem>
            </MenuContent>
          </Menu>

          <Button
            onClick={() => {
              setLoading(true);
              triggerRefresh();
            }}
            aria-label={`Refresh ${config.plural.toLowerCase()}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          >
            <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button
            render={<Link href={`${config.basePath}/new`} />}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            <span>Create {config.singular}</span>
          </Button>
        </div>
      </div>

      {fetchError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {fetchError}
        </div>
      ) : null}

      <BulkActionBar
        selectedCount={selectedIds.length}
        pageCount={activities.length}
        totalMatching={total}
        selectAllMatching={selectAllMatching}
        onSelectAllMatching={setSelectAllMatching}
        onClearSelection={clearSelection}
        entityLabel={config.plural.toLowerCase()}
      >
        <Button
          onClick={() => setMassUpdateOpen(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-blue-300 bg-white px-2.5 text-xs font-medium text-blue-900 hover:bg-blue-100"
        >
          <PencilLineIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mass Update</span>
        </Button>
        <Button
          onClick={() => setExportOpen(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-blue-300 bg-white px-2.5 text-xs font-medium text-blue-900 hover:bg-blue-100"
        >
          <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export</span>
        </Button>
        <Button
          render={<Link href={printHref} />}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-blue-300 bg-white px-2.5 text-xs font-medium text-blue-900 hover:bg-blue-100"
        >
          <PrinterIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Print</span>
        </Button>
        <Button
          onClick={() => setMassDeleteOpen(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-red-600 px-2.5 text-xs font-medium text-white hover:bg-red-700"
        >
          <Trash2Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mass Delete</span>
        </Button>
      </BulkActionBar>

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
            loading={loading}
            onResetFilters={
              activeFilterCount > 0 ? handleResetFilters : undefined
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
            ? `Delete ${deleteTarget.subject}?`
            : `Delete ${config.singular}?`
        }
        description={`This permanently removes the ${config.singular.toLowerCase()} from this workspace.`}
        confirmLabel={`Delete ${config.singular}`}
        onConfirm={handleSingleDelete}
      />

      <ConfirmDeleteDialog
        open={massDeleteOpen}
        onOpenChange={setMassDeleteOpen}
        title={`Delete ${selectedCount} selected ${config.plural.toLowerCase()}?`}
        description={`This permanently deletes all selected ${config.plural.toLowerCase()} from this workspace.`}
        confirmLabel={`Delete ${selectedCount} ${config.singular}${
          selectedCount === 1 ? "" : "s"
        }`}
        onConfirm={handleMassDelete}
      />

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
    </div>
  );
}
