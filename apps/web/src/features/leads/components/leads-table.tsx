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
  MailXIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { CrmAvatar } from "@/components/crm/crm-avatar";
import {
  DataTable,
  type DataTableColumn,
  type SortOrder,
} from "@/components/crm/data-table";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  formatCurrency,
  getIndustryLabel,
  getRatingLabel,
  getSourceLabel,
  getStatusLabel,
  RATING_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from "../leads.constants";
import type { LeadRecord } from "../leads.types";

interface LeadsTableProps {
  leads: LeadRecord[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  onRequestDelete: (lead: LeadRecord) => void;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  loading?: boolean;
  onResetFilters?: () => void;
  topBar?: ReactNode;
}

export function LeadsTable({
  leads,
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
}: LeadsTableProps) {
  const { tr, locale, formatDate, currency } = useI18n();

  const columns = useMemo<DataTableColumn<LeadRecord>[]>(
    () => [
      {
        key: "lastName",
        header: tr("Lead Name", "Tên khách hàng tiềm năng"),
        sortKey: "lastName",
        renderCell: (lead) => (
          <div className="flex min-w-44 items-center gap-2.5">
            <CrmAvatar
              src={lead.avatarUrl}
              name={lead.fullName}
              size="xs"
            />
            <div className="min-w-0">
              <Link
                href={`/leads/${lead.id}`}
                className="font-medium text-blue-700 hover:underline"
              >
                {lead.fullName}
              </Link>
              {lead.title ? (
                <p className="truncate text-xs text-slate-500">{lead.title}</p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        key: "company",
        header: tr("Company", "Công ty"),
        sortKey: "company",
        renderCell: (lead) => (
          <div className="min-w-36">
            <p className="font-medium text-slate-900">{lead.company}</p>
            {lead.industry ? (
              <p className="text-xs text-slate-500">
                {getIndustryLabel(lead.industry, locale)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "email",
        header: tr("Email", "Email"),
        sortKey: "email",
        renderCell: (lead) => (
          <div className="flex items-center gap-1.5 text-slate-700">
            <span className="max-w-48 truncate">{lead.email ?? "—"}</span>
            {lead.emailOptOut ? (
              <span
                title={tr("Email Opt Out enabled", "Đã bật từ chối nhận email")}
                className="inline-flex items-center gap-0.5 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800"
              >
                <MailXIcon className="h-3 w-3" aria-hidden="true" />
                {tr("Opt-out", "Từ chối email")}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        key: "phone",
        header: tr("Phone", "Điện thoại"),
        sortKey: "phone",
        renderCell: (lead) => (
          <span className="whitespace-nowrap text-slate-700">
            {lead.phone ?? lead.mobile ?? "—"}
          </span>
        ),
      },
      {
        key: "leadStatus",
        header: tr("Lead Status", "Trạng thái"),
        sortKey: "leadStatus",
        renderCell: (lead) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[lead.leadStatus]}`}
          >
            {getStatusLabel(lead.leadStatus, locale)}
          </span>
        ),
      },
      {
        key: "leadSource",
        header: tr("Lead Source", "Nguồn"),
        sortKey: "leadSource",
        renderCell: (lead) => (
          <span className="whitespace-nowrap text-slate-700">
            {getSourceLabel(lead.leadSource, locale)}
          </span>
        ),
      },
      {
        key: "rating",
        header: tr("Rating", "Đánh giá"),
        sortKey: "rating",
        renderCell: (lead) =>
          lead.rating ? (
            <span
              className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${RATING_BADGE_CLASSES[lead.rating]}`}
            >
              {getRatingLabel(lead.rating, locale)}
            </span>
          ) : (
            <span className="text-slate-400">—</span>
          ),
      },
      {
        key: "annualRevenue",
        header: tr("Annual Revenue", "Doanh thu hằng năm"),
        sortKey: "annualRevenue",
        align: "right",
        renderCell: (lead) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatCurrency(lead.annualRevenue, currency)}
          </span>
        ),
      },
      {
        key: "owner",
        header: tr("Lead Owner", "Người phụ trách"),
        renderCell: (lead) => (
          <span className="whitespace-nowrap text-slate-700">
            {lead.owner?.name ?? tr("Unassigned", "Chưa phân công")}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: tr("Created", "Ngày tạo"),
        sortKey: "createdAt",
        renderCell: (lead) => (
          <time
            dateTime={lead.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {formatDate(lead.createdAt)}
          </time>
        ),
      },
    ],
    [currency, formatDate, locale, tr],
  );

  return (
    <DataTable
      caption={tr("CRM Leads directory", "Danh sách khách hàng tiềm năng")}
      rows={leads}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(lead) => `${lead.fullName} (${lead.company})`}
      loading={loading}
      topBar={topBar}
      renderRowActions={(lead) => (
        <Menu>
          <MenuTrigger
            aria-label={tr(
              `Actions for ${lead.fullName}`,
              `Thao tác cho ${lead.fullName}`,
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
              render={<Link href={`/leads/${lead.id}`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <EyeIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              {tr("View Lead", "Xem chi tiết")}
            </MenuItem>
            {canUpdate ? (
              <MenuItem
                render={<Link href={`/leads/${lead.id}/edit`} />}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <PencilIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                {tr("Modify Lead", "Chỉnh sửa")}
              </MenuItem>
            ) : null}
            {canDelete ? (
              <>
                <MenuSeparator className="my-1 h-px bg-slate-100" />
                <MenuItem
                  destructive
                  onSelect={() => onRequestDelete(lead)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
                >
                  <MenuItemIcon>
                    <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                  </MenuItemIcon>
                  {tr("Delete Lead", "Xóa")}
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
              "No leads match your current filters.",
              "Không có khách hàng tiềm năng nào khớp với bộ lọc hiện tại.",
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
                href="/leads/new"
                className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
              >
                {tr("Create Lead", "Tạo khách hàng tiềm năng")}
              </Link>
            ) : null}
          </div>
        </div>
      }
    />
  );
}
