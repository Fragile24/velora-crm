"use client";

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIcon,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  EllipsisVerticalIcon,
  EyeIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import {
  DataTable,
  type DataTableColumn,
  type SortOrder,
} from "@/components/crm/data-table";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  formatDealDate,
  formatDealValue,
  getStageLabel,
  STAGE_BADGE_CLASSES,
} from "../deals.constants";
import type { DealRecord } from "../deals.types";

interface DealsTableProps {
  deals: DealRecord[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  onRequestDelete: (deal: DealRecord) => void;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  loading?: boolean;
  onResetFilters?: () => void;
  topBar?: ReactNode;
}

export function DealsTable({
  deals,
  selectedIds,
  onSelectedIdsChange,
  sortBy,
  sortOrder,
  onSortChange,
  onRequestDelete,
  canCreate = true,
  canUpdate = true,
  canDelete = true,
  loading,
  onResetFilters,
  topBar,
}: DealsTableProps) {
  const { tr, locale, formatDate } = useI18n();

  const columns = useMemo<DataTableColumn<DealRecord>[]>(
    () => [
      {
        key: "title",
        header: tr("Deal Title", "Tên cơ hội"),
        sortKey: "title",
        renderCell: (deal) => (
          <div className="min-w-52">
            <Link
              href={`/deals/${deal.id}`}
              className="font-medium text-blue-700 hover:underline"
            >
              {deal.title}
            </Link>
            <p className="truncate text-xs text-slate-500">
              {deal.contactName ?? tr("No contact", "Chưa có liên hệ")}
            </p>
          </div>
        ),
      },
      {
        key: "account",
        header: tr("Account", "Công ty"),
        renderCell: (deal) => (
          <span className="whitespace-nowrap text-slate-700">
            {deal.accountName ?? "—"}
          </span>
        ),
      },
      {
        key: "contact",
        header: tr("Contact", "Liên hệ"),
        renderCell: (deal) => (
          <div className="min-w-36">
            <p className="text-slate-700">{deal.contactName ?? "—"}</p>
            {deal.contact?.title ? (
              <p className="text-xs text-slate-500">{deal.contact.title}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "stage",
        header: tr("Stage", "Giai đoạn"),
        sortKey: "stage",
        renderCell: (deal) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${STAGE_BADGE_CLASSES[deal.stage]}`}
          >
            {getStageLabel(deal.stage, locale)}
          </span>
        ),
      },
      {
        key: "valueCents",
        header: tr("Value", "Giá trị"),
        sortKey: "valueCents",
        align: "right",
        renderCell: (deal) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatDealValue(deal.value, deal.currency, locale)}
          </span>
        ),
      },
      {
        key: "expectedCloseAt",
        header: tr("Expected Close", "Ngày chốt dự kiến"),
        sortKey: "expectedCloseAt",
        renderCell: (deal) => (
          <span className="whitespace-nowrap text-xs text-slate-600">
            {formatDealDate(deal.expectedCloseAt, locale)}
          </span>
        ),
      },
      {
        key: "owner",
        header: tr("Deal Owner", "Người phụ trách"),
        renderCell: (deal) => (
          <span className="whitespace-nowrap text-slate-700">
            {deal.owner?.name ?? tr("Unassigned", "Chưa phân công")}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: tr("Created", "Ngày tạo"),
        sortKey: "createdAt",
        renderCell: (deal) => (
          <time
            dateTime={deal.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {formatDate(deal.createdAt)}
          </time>
        ),
      },
    ],
    [tr, locale, formatDate],
  );

  return (
    <DataTable
      caption={tr("CRM Deals pipeline", "Danh sách cơ hội CRM")}
      rows={deals}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(deal) =>
        `${deal.title} (${deal.accountName ?? tr("No account", "Chưa có công ty")})`
      }
      loading={loading}
      topBar={topBar}
      renderRowActions={(deal) => (
        <Menu>
          <MenuTrigger
            aria-label={tr(
              `Actions for ${deal.title}`,
              `Thao tác cho ${deal.title}`,
            )}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <EllipsisVerticalIcon className="h-4 w-4" aria-hidden="true" />
          </MenuTrigger>
          <MenuContent
            align="end"
            sideOffset={4}
            className="min-w-40 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
          >
            <MenuItem
              render={<Link href={`/deals/${deal.id}`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <EyeIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              {tr("View Deal", "Xem cơ hội")}
            </MenuItem>
            {canUpdate ? (
              <MenuItem
                render={<Link href={`/deals/${deal.id}/edit`} />}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <PencilIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                {tr("Modify Deal", "Chỉnh sửa cơ hội")}
              </MenuItem>
            ) : null}
            {canDelete ? (
              <>
                <MenuSeparator className="my-1 h-px bg-slate-100" />
                <MenuItem
                  destructive
                  onSelect={() => onRequestDelete(deal)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
                >
                  <MenuItemIcon>
                    <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                  </MenuItemIcon>
                  {tr("Delete Deal", "Xóa cơ hội")}
                </MenuItem>
              </>
            ) : null}
          </MenuContent>
        </Menu>
      )}
      emptyState={
        <div className="space-y-2 py-4">
          <p className="text-sm font-medium text-slate-700">
            {tr(
              "No deals match your current filters.",
              "Không có cơ hội nào khớp với bộ lọc hiện tại.",
            )}
          </p>
          <div className="flex items-center justify-center gap-3">
            {onResetFilters ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-sm font-medium text-blue-700 hover:underline"
              >
                {tr("Reset filters", "Đặt lại bộ lọc")}
              </button>
            ) : null}
            {canCreate ? (
              <Link
                href="/deals/new"
                className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
              >
                {tr("Create Deal", "Tạo cơ hội")}
              </Link>
            ) : null}
          </div>
        </div>
      }
    />
  );
}
