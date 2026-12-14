"use client";

import {
  DownloadIcon,
  FileTextIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import {
  DataTable,
  type DataTableColumn,
  type SortOrder,
} from "@/components/crm/data-table";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  formatDocumentSize,
  getDocumentEntityHref,
  getDocumentEntityLabel,
} from "../documents.constants";
import type { DocumentRecord } from "../documents.types";

export function DocumentsTable({
  documents,
  sortBy,
  sortOrder,
  onSortChange,
  onDownload,
  onRequestDelete,
  canDelete,
  loading,
}: {
  documents: DocumentRecord[];
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  onDownload: (document: DocumentRecord) => void;
  onRequestDelete: (document: DocumentRecord) => void;
  canDelete: boolean;
  loading?: boolean;
}) {
  const { tr, locale, formatDateTime } = useI18n();

  const columns = useMemo<DataTableColumn<DocumentRecord>[]>(
    () => [
      {
        key: "name",
        header: tr("Document", "Tài liệu"),
        sortKey: "name",
        renderCell: (document) => (
          <div className="flex min-w-52 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"
            >
              <FileTextIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p
                className="truncate font-medium text-slate-900"
                title={document.name}
              >
                {document.name}
              </p>
              <p className="truncate text-xs text-slate-500">
                {document.mimeType || tr("File", "Tệp")}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "entity",
        header: tr("Related Record", "Bản ghi liên quan"),
        renderCell: (document) => {
          const href = getDocumentEntityHref(
            document.entityType,
            document.entityId,
          );
          const recordName =
            document.entityName ?? tr("Record removed", "Bản ghi đã bị xóa");
          return (
            <div className="min-w-40">
              <p className="text-xs font-medium text-slate-500">
                {getDocumentEntityLabel(document.entityType, locale)}
              </p>
              {href && document.entityName ? (
                <Link
                  href={href}
                  className="font-medium text-blue-700 hover:underline"
                >
                  {recordName}
                </Link>
              ) : (
                <p className="font-medium text-slate-900">{recordName}</p>
              )}
            </div>
          );
        },
      },
      {
        key: "sizeBytes",
        header: tr("Size", "Dung lượng"),
        sortKey: "sizeBytes",
        align: "right",
        renderCell: (document) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatDocumentSize(document.sizeBytes)}
          </span>
        ),
      },
      {
        key: "uploadedBy",
        header: tr("Uploaded By", "Người tải lên"),
        renderCell: (document) => (
          <span className="whitespace-nowrap text-slate-700">
            {document.uploadedBy?.name ??
              tr("Removed member", "Thành viên đã rời nhóm")}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: tr("Uploaded", "Thời gian tải lên"),
        sortKey: "createdAt",
        renderCell: (document) => (
          <time
            dateTime={document.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {formatDateTime(document.createdAt)}
          </time>
        ),
      },
    ],
    [formatDateTime, locale, tr],
  );

  return (
    <DataTable
      caption={tr("Documents", "Tài liệu")}
      rows={documents}
      columns={columns}
      selectedIds={[]}
      onSelectedIdsChange={() => undefined}
      selectable={false}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(document) => document.name}
      loading={loading}
      emptyState={
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-700">
            {tr("No documents found", "Không tìm thấy tài liệu nào")}
          </p>
          <p className="text-sm text-slate-500">
            {tr(
              "Upload documents from any lead, contact, account, deal, campaign, or activity detail page.",
              "Tải tài liệu lên từ trang chi tiết của khách hàng tiềm năng, liên hệ, tổ chức, cơ hội, chiến dịch hoặc hoạt động.",
            )}
          </p>
        </div>
      }
      renderRowActions={(document) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            aria-label={
              locale === "vi"
                ? `Tải xuống ${document.name}`
                : `Download ${document.name}`
            }
            title={tr("Download", "Tải xuống")}
            onClick={() => onDownload(document)}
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
              onClick={() => onRequestDelete(document)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Trash2Icon className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      )}
    />
  );
}
