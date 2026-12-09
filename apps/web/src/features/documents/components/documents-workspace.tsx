"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import {
  Input,
  InputClear,
  InputGroup,
} from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import {
  CheckIcon,
  ChevronDownIcon,
  RefreshCwIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import type { SortOrder } from "@/components/crm/data-table";
import { PaginationBar } from "@/components/crm/pagination-bar";
import { invalidateApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  deleteDocument,
  downloadDocument,
  listDocuments,
} from "../documents.api";
import { DOCUMENT_ENTITY_OPTIONS } from "../documents.constants";
import type {
  DocumentEntityType,
  DocumentQueryState,
  DocumentRecord,
} from "../documents.types";
import { DocumentsTable } from "./documents-table";

const TYPE_OPTIONS = [
  { value: "__all__", label: "All record types" },
  ...DOCUMENT_ENTITY_OPTIONS,
];

export function DocumentsWorkspace() {
  const { tenantSlug, can } = useTenant();
  const { t } = useI18n();
  const canRead = can("documents:read");
  const canDelete = can("documents:delete");

  const [search, setSearch] = useState("");
  const [entityType, setEntityType] = useState<DocumentEntityType | "">("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null);

  const queryState = useMemo<DocumentQueryState>(
    () => ({
      search,
      entityType,
      page,
      pageSize,
      sortBy,
      sortOrder,
    }),
    [entityType, page, pageSize, search, sortBy, sortOrder],
  );

  const lastSearchRef = useRef(search);

  useEffect(() => {
    if (!canRead) return;

    let active = true;
    const controller = new AbortController();
    // Debounce typing only; pagination and filter clicks fetch immediately.
    const searchChanged = lastSearchRef.current !== search;
    lastSearchRef.current = search;
    const timer = window.setTimeout(() => {
      listDocuments(queryState, tenantSlug, controller.signal)
        .then((response) => {
          if (!active) return;
          setDocuments(response.items);
          setTotal(response.meta.total);
          setFetchError(null);
          setLoading(false);
        })
        .catch((error) => {
          if (!active || controller.signal.aborted) return;
          setFetchError(
            error instanceof Error ? error.message : "Failed to load documents",
          );
          setLoading(false);
        });
    }, searchChanged ? 150 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [canRead, queryState, refreshTick, search, tenantSlug]);

  const handleSortChange = (nextSortBy: string) => {
    if (nextSortBy === sortBy) {
      setSortOrder((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(nextSortBy);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const handleDownload = async (document: DocumentRecord) => {
    try {
      await downloadDocument(document, tenantSlug);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to download document",
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteDocument(deleteTarget.id, tenantSlug);
    setDeleteTarget(null);
    toast.success("Document deleted");
    setRefreshTick((tick) => tick + 1);
  };

  if (!canRead) {
    return (
      <div className="flex w-full flex-1 flex-col gap-4 px-4 py-5 sm:px-6 lg:px-7">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Documents
          </h1>
          <p className="text-sm text-slate-500">{t("common.noPermission")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-1 flex-col gap-4 px-4 py-5 sm:px-6 lg:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Documents
          </h1>
          <p className="text-sm text-slate-500">
            Files attached to leads, contacts, accounts, deals, campaigns, and
            activities.
          </p>
        </div>

        <Button
          onClick={() => {
            setLoading(true);
            invalidateApiCache();
            setRefreshTick((tick) => tick + 1);
          }}
          aria-label="Refresh documents"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
        >
          <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="flex h-9 max-w-md flex-1 items-center rounded-md border border-slate-300 bg-white px-2.5 focus-within:border-blue-600">
          <SearchIcon
            className="h-3.5 w-3.5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <Input
            type="text"
            value={search}
            onValueChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search documents by name…"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="h-8 w-full border-0 bg-transparent px-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <InputClear
            aria-label="Clear search"
            className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-slate-700"
          >
            <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </InputClear>
        </InputGroup>

        <Select
          items={TYPE_OPTIONS}
          value={entityType || "__all__"}
          onValueChange={(next) => {
            setEntityType(
              next === "__all__" || !next ? "" : (next as DocumentEntityType),
            );
            setPage(1);
          }}
        >
          <SelectTrigger
            aria-label="Filter documents by record type"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <SelectValue />
            <ChevronDownIcon
              className="h-3.5 w-3.5 text-slate-500"
              aria-hidden="true"
            />
          </SelectTrigger>
          <SelectContent className="min-w-52 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            {TYPE_OPTIONS.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                {option.label}
                <SelectItemIndicator>
                  <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {fetchError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {fetchError}
        </div>
      ) : null}

      <DocumentsTable
        documents={documents}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortChange={handleSortChange}
        onDownload={handleDownload}
        onRequestDelete={setDeleteTarget}
        canDelete={canDelete}
        loading={loading}
      />

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
        }}
        entityLabel="documents"
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={deleteTarget ? `Delete ${deleteTarget.name}?` : "Delete document?"}
        description="This permanently removes the file from the workspace."
        confirmLabel="Delete Document"
        onConfirm={handleDelete}
      />
    </div>
  );
}
