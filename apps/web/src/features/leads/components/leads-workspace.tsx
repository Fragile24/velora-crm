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
  PaginatedLeadsResponse,
} from "../leads.types";
import { LeadsFilterPanel } from "./leads-filter-panel";
import { LeadsTable } from "./leads-table";

const ExportLeadsDialog = dynamic(
  () => import("./export-leads-dialog").then((m) => m.ExportLeadsDialog),
  { ssr: false },
);
const MassEmailDialog = dynamic(
  () => import("./mass-email-dialog").then((m) => m.MassEmailDialog),
  { ssr: false },
);
const MassUpdateDialog = dynamic(
  () => import("./mass-update-dialog").then((m) => m.MassUpdateDialog),
  { ssr: false },
);

export function LeadsWorkspace() {
  const { tenantSlug, members, can, hasFeature } = useTenant();
  const canCreate = can("leads:create");
  const canUpdate = can("leads:update");
  const canDelete = can("leads:delete");
  const canBulk = can("leads:bulk") && hasFeature("bulkActions");
  const canBulkUpdate = canBulk && canUpdate;
  const canBulkEmail = canBulk && hasFeature("massEmail");
  const canBulkDelete = canBulk && canDelete;
  const canExport = can("leads:export") && hasFeature("dataExport");
  const hasActionsMenu =
    canBulkUpdate || canBulkEmail || canExport || canBulkDelete;
  const { t, tr } = useI18n();
  const [showFilters, setShowFilters] = useState(true);
  const [filters, setFilters] = useState<LeadFilters>(EMPTY_LEAD_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const initialCached = useMemo(
    () =>
      peekApiCache<PaginatedLeadsResponse>(
        `/api/leads?${buildLeadSearchParams({
          filters: EMPTY_LEAD_FILTERS,
          page: 1,
          pageSize: 25,
          sortBy: "createdAt",
          sortOrder: "desc",
        }).toString()}`,
        tenantSlug,
      ),
    [tenantSlug],
  );

  const [leads, setLeads] = useState<LeadRecord[]>(
    () => initialCached?.items ?? [],
  );
  const [total, setTotal] = useState(() => initialCached?.meta.total ?? 0);
  const [loading, setLoading] = useState(() => !initialCached);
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
    invalidateApiCache(["/api/leads"]);
    setRefreshTick((tick) => tick + 1);
  }, []);

  const lastSearchRef = useRef(filters.search);

  useEffect(() => {
    const controller = new AbortController();
    const searchChanged = lastSearchRef.current !== filters.search;
    lastSearchRef.current = filters.search;

    const run = () => {
      listLeads(queryState, tenantSlug, controller.signal)
        .then((response) => {
          const targetPage = Math.max(1, response.meta.pageCount);
          if (queryState.page > targetPage) {
            setPage(targetPage);
            return;
          }
          setLeads(response.items);
          setTotal(response.meta.total);
          setFetchError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          setFetchError(
            err instanceof Error ? err.message : "__load_error__",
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
    toast.success(
      tr(`Deleted ${deleteTarget.fullName}`, `Đã xóa ${deleteTarget.fullName}`),
    );
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    setDeleteTarget(null);
    triggerRefresh();
  };

  const handleMassDelete = async () => {
    const result = await massDeleteLeads(bulkTarget, tenantSlug);
    toast.success(
      tr(
        `Deleted ${result.deletedCount} lead(s)`,
        `Đã xóa ${result.deletedCount} khách hàng tiềm năng`,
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
            {tr("Leads", "Khách hàng tiềm năng")}
          </h1>
          <p className="text-sm text-slate-500">
            {tr(
              "Capture, qualify, and convert prospective customers.",
              "Thu thập, sàng lọc và chuyển đổi khách hàng tiềm năng.",
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setShowFilters((v) => !v)}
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
                <DownloadIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>{tr("Export", "Xuất dữ liệu")}</span>
              </Button>

              <Button
                render={<Link href={printHref} />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <PrinterIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>{tr("Print View", "Bản in")}</span>
              </Button>
            </>
          ) : null}

          {hasActionsMenu ? (
            <Menu>
              <MenuTrigger className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <span>{tr("Actions", "Thao tác")}</span>
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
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
                {canBulkEmail ? (
                  <MenuItem
                    disabled={!hasSelection}
                    onSelect={() => setMassEmailOpen(true)}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-disabled:opacity-45 data-highlighted:bg-slate-100"
                  >
                    <MenuItemIcon>
                      <MailIcon className="h-4 w-4" aria-hidden="true" />
                    </MenuItemIcon>
                    {tr("Mass Email", "Gửi email hàng loạt")}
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
                      {tr("Export Leads", "Xuất khách hàng tiềm năng")}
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
                {canBulkDelete && (canBulkUpdate || canBulkEmail || canExport) ? (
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
            aria-label={tr("Refresh leads", "Làm mới danh sách khách hàng tiềm năng")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          >
            <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
          </Button>

          {canCreate ? (
            <Button
              render={<Link href="/leads/new" />}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              <PlusIcon className="h-4 w-4" aria-hidden="true" />
              <span>{tr("Create Lead", "Tạo khách hàng tiềm năng")}</span>
            </Button>
          ) : null}
        </div>
      </div>

      {fetchError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {fetchError === "__load_error__"
            ? tr("Failed to load leads", "Không thể tải danh sách khách hàng tiềm năng")
            : fetchError}
        </div>
      ) : null}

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
            canCreate={canCreate}
            canUpdate={canUpdate}
            canDelete={canDelete}
            loading={loading}
            onResetFilters={activeFilterCount > 0 ? handleResetFilters : undefined}
            topBar={
              hasActionsMenu ? (
                <BulkActionBar
                  selectedCount={selectedIds.length}
                  selectedOnPageCount={
                    selectAllMatching
                      ? leads.length
                      : leads.filter((item) => selectedIds.includes(item.id)).length
                  }
                  pageCount={leads.length}
                  totalMatching={total}
                  selectAllMatching={selectAllMatching}
                  onSelectAllMatching={setSelectAllMatching}
                  onClearSelection={clearSelection}
                  entityLabel="leads"
                >
                  {canBulkUpdate || canBulkEmail ? (
                    <BulkActionGroup label={t("bulk.group.primary")}>
                      {canBulkUpdate ? (
                        <BulkActionButton
                          onClick={() => setMassUpdateOpen(true)}
                          icon={<PencilLineIcon className="h-3.5 w-3.5" />}
                        >
                          {t("bulk.action.update")}
                        </BulkActionButton>
                      ) : null}
                      {canBulkEmail ? (
                        <BulkActionButton
                          onClick={() => setMassEmailOpen(true)}
                          icon={<MailIcon className="h-3.5 w-3.5" />}
                        >
                          {t("bulk.action.email")}
                        </BulkActionButton>
                      ) : null}
                    </BulkActionGroup>
                  ) : null}
                  {(canBulkUpdate || canBulkEmail) && (canExport || canBulkDelete) ? (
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
            entityLabel={tr("leads", "khách hàng tiềm năng")}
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
            ? tr(`Delete ${deleteTarget.fullName}?`, `Xóa ${deleteTarget.fullName}?`)
            : tr("Delete lead?", "Xóa khách hàng tiềm năng?")
        }
        description={tr(
          "This permanently removes the lead record from this workspace.",
          "Thao tác này sẽ xóa vĩnh viễn khách hàng tiềm năng khỏi không gian làm việc.",
        )}
        confirmLabel={tr("Delete Lead", "Xóa khách hàng tiềm năng")}
        onConfirm={handleSingleDelete}
      />

      <ConfirmDeleteDialog
        open={massDeleteOpen}
        onOpenChange={setMassDeleteOpen}
        title={tr(
          `Delete ${selectedCount} selected lead(s)?`,
          `Xóa ${selectedCount} khách hàng tiềm năng đã chọn?`,
        )}
        description={tr(
          "This permanently deletes all selected leads from this workspace. This action cannot be undone.",
          "Thao tác này sẽ xóa vĩnh viễn tất cả khách hàng tiềm năng đã chọn khỏi không gian làm việc và không thể hoàn tác.",
        )}
        confirmLabel={tr(
          `Delete ${selectedCount} Lead${selectedCount === 1 ? "" : "s"}`,
          `Xóa ${selectedCount} khách hàng tiềm năng`,
        )}
        onConfirm={handleMassDelete}
      />

      {massUpdateOpen ? (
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
      ) : null}

      {massEmailOpen ? (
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
      ) : null}

      {exportOpen ? (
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
      ) : null}
    </div>
  );
}
