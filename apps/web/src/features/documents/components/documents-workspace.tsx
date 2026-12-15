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
import { invalidateApiCache, peekApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  deleteDocument,
  downloadDocument,
  listDocuments,
} from "../documents.api";
import { getDocumentEntityOptions } from "../documents.constants";
import type {
  DocumentEntityType,
  DocumentQueryState,
  DocumentRecord,
} from "../documents.types";
import { DocumentsTable } from "./documents-table";

export function DocumentsWorkspace() {
  const { tenantSlug, can } = useTenant();
  const { t, tr, locale } = useI18n();
  const canRead = can("documents:read");
  const canDelete = can("documents:delete");

  const typeOptions = useMemo(
    () => [
      {
        value: "__all__",
        label: tr("All record types", "Tất cả loại bản ghi"),
      },
      ...getDocumentEntityOptions(locale),
    ],
    [locale, tr],
  );

  const [search, setSearch] = useState("");
  const [entityType, setEntityType] = useState<DocumentEntityType | "">("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const initialCached = useMemo(
    () =>
      peekApiCache<{ items: DocumentRecord[]; meta: { total: number } }>(
        "/api/documents?page=1&pageSize=25&sortBy=createdAt&sortOrder=desc",
        tenantSlug,
      ),
    [tenantSlug],
  );

  const [documents, setDocuments] = useState<DocumentRecord[]>(
    () => initialCached?.items ?? [],
  );
  const [total, setTotal] = useState(() => initialCached?.meta.total ?? 0);
  const [loading, setLoading] = useState(() => !initialCached);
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
    const searchChanged = lastSearchRef.current !== search;
    lastSearchRef.current = search;

    const run = () => {
      listDocuments(queryState, tenantSlug, controller.signal)
        .then((response) => {
          if (!active) return;
          const targetPage = Math.max(1, response.meta.pageCount);
          if (queryState.page > targetPage) {
            setPage(targetPage);
            return;
          }
          setDocuments(response.items);
          setTotal(response.meta.total);
          setFetchError(null);
          setLoading(false);
        })
        .catch((error) => {
          if (!active || controller.signal.aborted) return;
          setFetchError(
            error instanceof Error
              ? error.message
              : tr("Failed to load documents", "Không thể tải tài liệu"),
          );
          setLoading(false);
        });
    };

    if (!searchChanged) {
      run();
      return () => {
        active = false;
        controller.abort();
      };
    }

    const timer = window.setTimeout(run, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [canRead, queryState, refreshTick, search, tenantSlug, tr]);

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
        error instanceof Error
          ? error.message
          : tr("Failed to download document", "Không thể tải tài liệu xuống"),
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteDocument(deleteTarget.id, tenantSlug);
    setDeleteTarget(null);
    toast.success(tr("Document deleted", "Đã xóa tài liệu"));
    setRefreshTick((tick) => tick + 1);
  };

  if (!canRead) {
    return (
      <div className="flex w-full flex-1 flex-col gap-4 px-4 py-5 sm:px-6 lg:px-7">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {tr("Documents", "Tài liệu")}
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
            {tr("Documents", "Tài liệu")}
          </h1>
          <p className="text-sm text-slate-500">
            {tr(
              "Files attached to leads, contacts, accounts, deals, campaigns, and activities.",
              "Tệp đính kèm trong khách hàng tiềm năng, liên hệ, tổ chức, cơ hội, chiến dịch và hoạt động.",
            )}
          </p>
        </div>

        <Button
          onClick={() => {
            setLoading(true);
            invalidateApiCache();
            setRefreshTick((tick) => tick + 1);
          }}
          aria-label={tr("Refresh documents", "Làm mới tài liệu")}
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
            placeholder={tr(
              "Search documents by name…",
              "Tìm tài liệu theo tên…",
            )}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="h-8 w-full border-0 bg-transparent px-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <InputClear
            aria-label={tr("Clear search", "Xóa tìm kiếm")}
            className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-slate-700"
          >
            <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </InputClear>
        </InputGroup>

        <Select
          items={typeOptions}
          value={entityType || "__all__"}
          onValueChange={(next) => {
            setEntityType(
              next === "__all__" || !next ? "" : (next as DocumentEntityType),
            );
            setPage(1);
          }}
        >
          <SelectTrigger
            aria-label={tr(
              "Filter documents by record type",
              "Lọc tài liệu theo loại bản ghi",
            )}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <SelectValue />
            <ChevronDownIcon
              className="h-3.5 w-3.5 text-slate-500"
              aria-hidden="true"
            />
          </SelectTrigger>
          <SelectContent className="min-w-52 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            {typeOptions.map((option) => (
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
        entityLabel={tr("documents", "tài liệu")}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget
            ? locale === "vi"
              ? `Xóa ${deleteTarget.name}?`
              : `Delete ${deleteTarget.name}?`
            : tr("Delete document?", "Xóa tài liệu?")
        }
        description={tr(
          "This permanently removes the file from the workspace.",
          "Thao tác này sẽ xóa vĩnh viễn tệp khỏi không gian làm việc.",
        )}
        confirmLabel={tr("Delete Document", "Xóa tài liệu")}
        onConfirm={handleDelete}
      />
    </div>
  );
}
