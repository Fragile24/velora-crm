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
import { useMemo } from "react";
import {
  DataTable,
  type DataTableColumn,
  type SortOrder,
} from "@/components/crm/data-table";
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
  loading?: boolean;
  onResetFilters?: () => void;
}

export function CampaignsTable({
  campaigns,
  selectedIds,
  onSelectedIdsChange,
  sortBy,
  sortOrder,
  onSortChange,
  onRequestDelete,
  loading,
  onResetFilters,
}: CampaignsTableProps) {
  const columns = useMemo<DataTableColumn<CampaignRecord>[]>(
    () => [
      {
        key: "name",
        header: "Campaign Name",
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
        header: "Type",
        sortKey: "type",
        renderCell: (campaign) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[campaign.type]}`}
          >
            {getCampaignTypeLabel(campaign.type)}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        sortKey: "status",
        renderCell: (campaign) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[campaign.status]}`}
          >
            {getCampaignStatusLabel(campaign.status)}
          </span>
        ),
      },
      {
        key: "startDate",
        header: "Start",
        sortKey: "startDate",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap text-xs text-slate-600">
            {formatCampaignDate(campaign.startDate)}
          </span>
        ),
      },
      {
        key: "endDate",
        header: "End",
        sortKey: "endDate",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap text-xs text-slate-600">
            {formatCampaignDate(campaign.endDate)}
          </span>
        ),
      },
      {
        key: "budget",
        header: "Budget",
        sortKey: "budget",
        align: "right",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatCampaignMoney(campaign.budget)}
          </span>
        ),
      },
      {
        key: "expectedRevenue",
        header: "Expected Revenue",
        sortKey: "expectedRevenue",
        align: "right",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatCampaignMoney(campaign.expectedRevenue)}
          </span>
        ),
      },
      {
        key: "owner",
        header: "Campaign Owner",
        renderCell: (campaign) => (
          <span className="whitespace-nowrap text-slate-700">
            {campaign.owner?.name ?? "Unassigned"}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: "Created",
        sortKey: "createdAt",
        renderCell: (campaign) => (
          <time
            dateTime={campaign.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {new Date(campaign.createdAt).toLocaleDateString()}
          </time>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      caption="CRM Campaigns"
      rows={campaigns}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(campaign) => campaign.name}
      loading={loading}
      renderRowActions={(campaign) => (
        <Menu>
          <MenuTrigger
            aria-label={`Actions for ${campaign.name}`}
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
              View Campaign
            </MenuItem>
            <MenuItem
              render={<Link href={`/campaigns/${campaign.id}/edit`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              Modify Campaign
            </MenuItem>
            <MenuSeparator className="my-1 h-px bg-slate-100" />
            <MenuItem
              destructive
              onSelect={() => onRequestDelete(campaign)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
            >
              <MenuItemIcon>
                <Trash2Icon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              Delete Campaign
            </MenuItem>
          </MenuContent>
        </Menu>
      )}
      emptyState={
        <div className="space-y-2 py-4">
          <p className="text-sm font-medium text-slate-700">
            No campaigns match your current filters.
          </p>
          <div className="flex items-center justify-center gap-3">
            {onResetFilters ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-sm font-medium text-blue-700 hover:underline"
              >
                Reset filters
              </button>
            ) : null}
            <Link
              href="/campaigns/new"
              className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
            >
              Create Campaign
            </Link>
          </div>
        </div>
      }
    />
  );
}
