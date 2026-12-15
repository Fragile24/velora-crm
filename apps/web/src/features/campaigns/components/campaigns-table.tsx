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
  formatCampaignDate,
  formatCampaignMoney,
  getCampaignStatusLabel,
  getCampaignTypeLabel,
  STATUS_BADGE_CLASSES,
  TYPE_BADGE_CLASSES,
} from "../campaigns.constants";
import type { CampaignRecord } from "../campaigns.types";

interface CampaignsTableProps {
  campaigns: CampaignRecord[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  onRequestDelete: (campaign: CampaignRecord) => void;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  loading?: boolean;
  onResetFilters?: () => void;
  topBar?: ReactNode;
}

export function CampaignsTable({
  campaigns,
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
}: CampaignsTableProps) {
  const { tr, locale, formatDate } = useI18n();

  const columns = useMemo<DataTableColumn<CampaignRecord>[]>(
    () => [
      {
        key: "name",
        header: tr("Campaign Name", "Tên chiến dịch"),
        sortKey: "name",
        renderCell: (campaign) => (
          <div className="min-w-48">
            <Link
              href={`/campaigns/${campaign.id}`}
              className="font-medium text-blue-700 hover:underline"
            >
              {campaign.name}
            </Link>
            {campaign.description ? (
              <p className="max-w-56 truncate text-xs text-slate-500">
                {campaign.description}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "type",
        header: tr("Type", "Loại"),
        sortKey: "type",
        renderCell: (campaign) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[campaign.type]}`}
          >
            {getCampaignTypeLabel(campaign.type, locale)}
          </span>
        ),
      },
      {
        key: "status",
        header: tr("Status", "Trạng thái"),
        sortKey: "status",
        renderCell: (campaign) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[campaign.status]}`}
          >
            {getCampaignStatusLabel(campaign.status, locale)}
          </span>
        ),
      },
      {
        key: "startDate",
        header: tr("Start", "Bắt đầu"),
        sortKey: "startDate",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap text-xs text-slate-600">
            {formatCampaignDate(campaign.startDate, locale)}
          </span>
        ),
      },
      {
        key: "endDate",
        header: tr("End", "Kết thúc"),
        sortKey: "endDate",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap text-xs text-slate-600">
            {formatCampaignDate(campaign.endDate, locale)}
          </span>
        ),
      },
      {
        key: "budget",
        header: tr("Budget", "Ngân sách"),
        sortKey: "budget",
        align: "right",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatCampaignMoney(campaign.budget, locale)}
          </span>
        ),
      },
      {
        key: "expectedRevenue",
        header: tr("Expected Revenue", "Doanh thu dự kiến"),
        sortKey: "expectedRevenue",
        align: "right",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatCampaignMoney(campaign.expectedRevenue, locale)}
          </span>
        ),
      },
      {
        key: "owner",
        header: tr("Campaign Owner", "Người phụ trách"),
        renderCell: (campaign) => (
          <span className="whitespace-nowrap text-slate-700">
            {campaign.owner?.name ?? tr("Unassigned", "Chưa phân công")}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: tr("Created", "Ngày tạo"),
        sortKey: "createdAt",
        renderCell: (campaign) => (
          <time
            dateTime={campaign.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {formatDate(campaign.createdAt)}
          </time>
        ),
      },
    ],
    [formatDate, locale, tr],
  );

  return (
    <DataTable
      caption={tr("CRM Campaigns", "Danh sách chiến dịch CRM")}
      rows={campaigns}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(campaign) => campaign.name}
      loading={loading}
      topBar={topBar}
      renderRowActions={(campaign) => (
        <Menu>
          <MenuTrigger
            aria-label={tr(
              `Actions for ${campaign.name}`,
              `Thao tác cho ${campaign.name}`,
            )}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <EllipsisVerticalIcon className="h-4 w-4" aria-hidden="true" />
          </MenuTrigger>
          <MenuContent
            align="end"
            sideOffset={4}
            className="min-w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
          >
            <MenuItem
              render={<Link href={`/campaigns/${campaign.id}`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <EyeIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              {tr("View Campaign", "Xem chiến dịch")}
            </MenuItem>
            {canUpdate ? (
              <MenuItem
                render={<Link href={`/campaigns/${campaign.id}/edit`} />}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <PencilIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                {tr("Modify Campaign", "Chỉnh sửa chiến dịch")}
              </MenuItem>
            ) : null}
            {canDelete ? (
              <>
                <MenuSeparator className="my-1 h-px bg-slate-100" />
                <MenuItem
                  destructive
                  onSelect={() => onRequestDelete(campaign)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
                >
                  <MenuItemIcon>
                    <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                  </MenuItemIcon>
                  {tr("Delete Campaign", "Xóa chiến dịch")}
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
              "No campaigns match your current filters.",
              "Không có chiến dịch nào khớp với bộ lọc hiện tại.",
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
                href="/campaigns/new"
                className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
              >
                {tr("Create Campaign", "Tạo chiến dịch")}
              </Link>
            ) : null}
          </div>
        </div>
      }
    />
  );
}
