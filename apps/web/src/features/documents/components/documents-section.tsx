"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import {
  DownloadIcon,
  FileTextIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { CRM_FORM_SECTION_CLASS } from "@/components/crm/form-styles";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  deleteDocument,
  downloadDocument,
  listDocuments,
  uploadDocument,
} from "../documents.api";
import {
  formatDocumentSize,
  MAX_DOCUMENT_BYTES,
} from "../documents.constants";
import type { DocumentEntityType, DocumentRecord } from "../documents.types";

export interface DocumentsSectionProps {
  entityType: DocumentEntityType;
  entityId: string;
}

export function DocumentsSection({
  entityType,
  entityId,
}: DocumentsSectionProps) {
  const headingId = useId();
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { tenantSlug, can } = useTenant();
  const { tr, locale, formatDateTime } = useI18n();
  const canRead = can("documents:read");
  const canUpload = can("documents:create");
  const canDelete = can("documents:delete");

  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null);

  useEffect(() => {
    if (!canRead) return;

    let active = true;
    const controller = new AbortController();

    listDocuments(
      {
        search: "",
        entityType,
        entityId,
        page: 1,
        pageSize: 100,
        sortBy: "createdAt",
        sortOrder: "desc",
      },
      tenantSlug,
      controller.signal,
    )
      .then((response) => {
        if (!active) return;
        setDocuments(response.items);
        setTotal(response.meta.total);
        setLoadError(null);
        setLoading(false);
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : tr("Failed to load documents", "Không thể tải tài liệu"),
        );
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [canRead, entityId, entityType, refreshTick, tenantSlug, tr]);

  const handleFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size <= 0) {
      setUploadError(tr("This file is empty.", "Tệp này trống."));
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      setUploadError(
        tr(
          "Documents must be 5 MB or smaller.",
          "Tài liệu phải có dung lượng từ 5 MB trở xuống.",
        ),
      );
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const created = await uploadDocument(
        { entityType, entityId, file },
        tenantSlug,
      );
      setDocuments((current) => [created, ...current]);
      setTotal((current) => current + 1);
      toast.success(
        locale === "vi"
          ? `Đã tải lên ${created.name}`
          : `Uploaded ${created.name}`,
      );
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : tr("Failed to upload document", "Không thể tải tài liệu lên"),
      );
    } finally {
      setUploading(false);
    }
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
    setDocuments((current) =>
      current.filter((document) => document.id !== deleteTarget.id),
    );
    setTotal((current) => Math.max(0, current - 1));
    setDeleteTarget(null);
    toast.success(tr("Document deleted", "Đã xóa tài liệu"));
  };

  if (!canRead) {
    return null;
  }

  return (
    <section
      aria-labelledby={headingId}
      className={CRM_FORM_SECTION_CLASS}
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id={headingId}
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900"
          >
            <FileTextIcon
              className="h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <span>{tr("Documents", "Tài liệu")}</span>
            {total > 0 ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {total}
              </span>
            ) : null}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {tr(
              "Attach files to this record. Each document can be up to 5 MB.",
              "Đính kèm tệp vào bản ghi này. Mỗi tài liệu tối đa 5 MB.",
            )}
          </p>
        </div>

        {canUpload ? (
          <div className="no-print flex shrink-0 items-center gap-2">
            <input
              ref={fileInputRef}
              id={inputId}
              type="file"
              tabIndex={-1}
              aria-label={tr(
                "Choose a document to upload",
                "Chọn tài liệu để tải lên",
              )}
              className="visually-hidden"
              onChange={handleFileChange}
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <UploadIcon className="h-4 w-4" aria-hidden="true" />
              <span>
                {uploading
                  ? tr("Uploading…", "Đang tải lên…")
                  : tr("Add document", "Thêm tài liệu")}
              </span>
            </Button>
          </div>
        ) : null}
      </div>

      {uploadError ? (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {uploadError}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">
          {tr("Loading documents…", "Đang tải tài liệu…")}
        </p>
      ) : loadError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshTick((tick) => tick + 1);
            }}
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            {tr("Try again", "Thử lại")}
          </button>
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center">
          <p className="text-sm font-medium text-slate-700">
            {tr("No documents yet", "Chưa có tài liệu nào")}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {canUpload
              ? tr(
                  "Upload a proposal, contract, or any file up to 5 MB.",
                  "Tải lên đề xuất, hợp đồng hoặc bất kỳ tệp nào tối đa 5 MB.",
                )
              : tr(
                  "Files uploaded by your team will appear here.",
                  "Tệp do nhóm của bạn tải lên sẽ hiển thị tại đây.",
                )}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {documents.map((document) => (
            <li
              key={document.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"
              >
                <FileTextIcon className="h-4 w-4" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">
                  {document.name}
                </p>
                <p className="text-xs text-slate-500">
                  {formatDocumentSize(document.sizeBytes)}
                  {" · "}
                  {document.uploadedBy?.name ??
                    tr("Removed member", "Thành viên đã rời nhóm")}
                  {" · "}
                  <time dateTime={document.createdAt}>
                    {formatDateTime(document.createdAt)}
                  </time>
                </p>
              </div>

              <div className="no-print flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={
                    locale === "vi"
                      ? `Tải xuống ${document.name}`
                      : `Download ${document.name}`
                  }
                  title={tr("Download", "Tải xuống")}
                  onClick={() => handleDownload(document)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                </button>
                {canDelete ? (
                  <button
                    type="button"
                    aria-label={
                      locale === "vi"
                        ? `Xóa ${document.name}`
                        : `Delete ${document.name}`
                    }
                    title={tr("Delete", "Xóa")}
                    onClick={() => setDeleteTarget(document)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!loading && total > documents.length ? (
        <p className="mt-3 text-xs text-slate-500">
          {tr(
            "Showing the 100 most recent documents. Open the Documents module to see everything.",
            "Đang hiển thị 100 tài liệu gần nhất. Mở mục Tài liệu để xem toàn bộ.",
          )}
        </p>
      ) : null}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={tr("Delete this document?", "Xóa tài liệu này?")}
        description={tr(
          "This permanently removes the file from this record.",
          "Thao tác này sẽ xóa vĩnh viễn tệp khỏi bản ghi này.",
        )}
        confirmLabel={tr("Delete Document", "Xóa tài liệu")}
        onConfirm={handleDelete}
      />
    </section>
  );
}
