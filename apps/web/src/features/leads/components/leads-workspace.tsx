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
  MailIcon,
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
  buildLeadSearchParams,
  deleteLead,
  listLeads,
  massDeleteLeads,
  serializeLeadFilters,
} from "../leads.api";
import { countActiveFilters, EMPTY_LEAD_FILTERS } from "../leads.constants";
import type {
  BulkLeadTarget,
  LeadFilters,
  LeadQueryState,
  LeadRecord,
} from "../leads.types";
import { ExportLeadsDialog } from "./export-leads-dialog";
import { LeadsFilterPanel } from "./leads-filter-panel";
import { LeadsTable } from "./leads-table";
import { MassEmailDialog } from "./mass-email-dialog";
import { MassUpdateDialog } from "./mass-update-dialog";

export function LeadsWorkspace() {
  const { tenantSlug, members } = useTenant();
  const [showFilters, setShowFilters] = useState(true);
  const [filters, setFilters] = useState<LeadFilters>(EMPTY_LEAD_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectAllMatching, setSelectAllMatching] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<LeadRecord | null>(null);
  const [massDeleteOpen, setMassDeleteOpen] = useState(false);
  const [massUpdateOpen, setMassUpdateOpen] = useState(false);
  const [massEmailOpen, setMassEmailOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const queryState = useMemo<LeadQueryState>(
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
    // Debounce typing only; pagination, sorting, and filter clicks fetch now.
    const searchChanged = lastSearchRef.current !== filters.search;
    lastSearchRef.current = filters.search;
    const timer = window.setTimeout(() => {
      listLeads(queryState, tenantSlug, controller.signal)
        .then((response) => {
          setLeads(response.items);
          setTotal(response.meta.total);
          setFetchError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          setFetchError(
            err instanceof Error ? err.message : "Failed to load leads",
          );
          setLoading(false);
        });
    }, searchChanged ? 140 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters.search, queryState, tenantSlug, refreshTick]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectAllMatching(false);
  }, []);

  const handleFiltersChange = (next: LeadFilters) => {
    setFilters(next);
    setPage(1);
    setLoading(true);
    clearSelection();
  };

  const handleResetFilters = () => {
    setFilters(EMPTY_LEAD_FILTERS);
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

  const bulkTarget = useMemo<BulkLeadTarget>(
    () =>
      selectAllMatching
        ? { selectAllMatching: true, filters: serializeLeadFilters(filters) }
        : { ids: selectedIds },
    [filters, selectAllMatching, selectedIds],
  );

  const selectedVisibleLeads = useMemo(
    () =>
      selectAllMatching
        ? leads
        : leads.filter((lead) => selectedIds.includes(lead.id)),
    [leads, selectAllMatching, selectedIds],
  );

  const printHref = useMemo(() => {
    const params = buildLeadSearchParams({
      ...queryState,
      page: 1,
      pageSize: 100,
    });
    if (selectedIds.length > 0 && !selectAllMatching) {
      params.set("ids", selectedIds.join(","));
    }
    return `/leads/print?${params.toString()}`;
  }, [queryState, selectedIds, selectAllMatching]);

  const handleSingleDelete = async () => {
    if (!deleteTarget) return;
    await deleteLead(deleteTarget.id, tenantSlug);
    toast.success(`Deleted ${deleteTarget.fullName}`);
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    setDeleteTarget(null);
    triggerRefresh();
  };

  const handleMassDelete = async () => {
    const result = await massDeleteLeads(bulkTarget, tenantSlug);
    toast.success(`Deleted ${result.deletedCount} lead(s)`);
    clearSelection();
    triggerRefresh();
  };

  return (
    <div className="flex w-full flex-1 flex-col gap-4 px-4 py-5 sm:px-6 lg:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Leads
          </h1>
          <p className="text-sm text-slate-500">
            Capture, qualify, and convert prospective customers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setShowFilters((v) => !v)}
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
            <DownloadIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>Export</span>
          </Button>

          <Button
            render={<Link href={printHref} />}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <PrinterIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>Print View</span>
          </Button>

          <Menu>
            <MenuTrigger className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <span>Actions</span>
              <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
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
                disabled={!hasSelection}
                onSelect={() => setMassEmailOpen(true)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-disabled:opacity-45 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <MailIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                Mass Email
              </MenuItem>
              <MenuItem
                onSelect={() => setExportOpen(true)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                Export Leads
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
            aria-label="Refresh leads"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          >
            <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button
            render={<Link href="/leads/new" />}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            <span>Create Lead</span>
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
        pageCount={leads.length}
        totalMatching={total}
        selectAllMatching={selectAllMatching}
        onSelectAllMatching={setSelectAllMatching}
        onClearSelection={clearSelection}
        entityLabel="leads"
      >
        <Button
          onClick={() => setMassUpdateOpen(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-blue-300 bg-white px-2.5 text-xs font-medium text-blue-900 hover:bg-blue-100"
        >
          <PencilLineIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mass Update</span>
        </Button>
        <Button
          onClick={() => setMassEmailOpen(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-blue-300 bg-white px-2.5 text-xs font-medium text-blue-900 hover:bg-blue-100"
        >
          <MailIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mass Email</span>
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
          <LeadsFilterPanel
            filters={filters}
            members={members}
            onChange={handleFiltersChange}
            onReset={handleResetFilters}
          />
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <LeadsTable
            leads={leads}
            selectedIds={selectAllMatching ? leads.map((l) => l.id) : selectedIds}
            onSelectedIdsChange={handleSelectedIdsChange}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
            onRequestDelete={setDeleteTarget}
            loading={loading}
            onResetFilters={activeFilterCount > 0 ? handleResetFilters : undefined}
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
            entityLabel="leads"
          />
        </div>
      </div>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={deleteTarget ? `Delete ${deleteTarget.fullName}?` : "Delete lead?"}
        description="This permanently removes the lead record from this workspace."
        confirmLabel="Delete Lead"
        onConfirm={handleSingleDelete}
      />

      <ConfirmDeleteDialog
        open={massDeleteOpen}
        onOpenChange={setMassDeleteOpen}
        title={`Delete ${selectedCount} selected lead(s)?`}
        description="This permanently deletes all selected leads from this workspace. This action cannot be undone."
        confirmLabel={`Delete ${selectedCount} Lead${selectedCount === 1 ? "" : "s"}`}
        onConfirm={handleMassDelete}
      />

      <MassUpdateDialog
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

      <MassEmailDialog
        open={massEmailOpen}
        onOpenChange={setMassEmailOpen}
        target={bulkTarget}
        targetCount={selectedCount}
        sampleLeads={selectedVisibleLeads}
        tenantSlug={tenantSlug}
        onSuccess={() => {
          clearSelection();
        }}
      />

      <ExportLeadsDialog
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
