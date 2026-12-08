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
import { CrmAvatar } from "@/components/crm/crm-avatar";
import {
  DataTable,
  type DataTableColumn,
  type SortOrder,
} from "@/components/crm/data-table";
import {
  formatAccountRevenue,
  getAccountTypeLabel,
  TYPE_BADGE_CLASSES,
} from "../accounts.constants";
import type { AccountRecord } from "../accounts.types";

interface AccountsTableProps {
  accounts: AccountRecord[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  onRequestDelete: (account: AccountRecord) => void;
  loading?: boolean;
  onResetFilters?: () => void;
}

export function AccountsTable({
  accounts,
  selectedIds,
  onSelectedIdsChange,
  sortBy,
  sortOrder,
  onSortChange,
  onRequestDelete,
  loading,
  onResetFilters,
}: AccountsTableProps) {
  const columns = useMemo<DataTableColumn<AccountRecord>[]>(
    () => [
      {
        key: "name",
        header: "Account Name",
        sortKey: "name",
        renderCell: (account) => (
          <div className="flex min-w-44 items-center gap-2.5">
            <CrmAvatar
              src={account.avatarUrl}
              name={account.name}
              kind="organization"
              shape="square"
              size="xs"
            />
            <div className="min-w-0">
              <Link
                href={`/accounts/${account.id}`}
                className="font-medium text-blue-700 hover:underline"
              >
                {account.name}
              </Link>
              {account.domain ? (
                <p className="truncate text-xs text-slate-500">
                  {account.domain}
                </p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        key: "type",
        header: "Type",
        sortKey: "type",
        renderCell: (account) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[account.type]}`}
          >
            {getAccountTypeLabel(account.type)}
          </span>
        ),
      },
      {
        key: "industry",
        header: "Industry",
        sortKey: "industry",
        renderCell: (account) => (
          <span className="whitespace-nowrap text-slate-700">
            {account.industry ?? "—"}
          </span>
        ),
      },
      {
        key: "noOfEmployees",
        header: "Employees",
        sortKey: "noOfEmployees",
        align: "right",
        renderCell: (account) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {account.noOfEmployees !== null
              ? account.noOfEmployees.toLocaleString()
              : "—"}
          </span>
        ),
      },
      {
        key: "annualRevenue",
        header: "Annual Revenue",
        sortKey: "annualRevenue",
        align: "right",
        renderCell: (account) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatAccountRevenue(account.annualRevenue)}
          </span>
        ),
      },
      {
        key: "contactCount",
        header: "Contacts",
        align: "right",
        renderCell: (account) => (
          <span className="whitespace-nowrap text-slate-700">
            {account.contactCount}
          </span>
        ),
      },
      {
        key: "dealCount",
        header: "Deals",
        align: "right",
        renderCell: (account) => (
          <span className="whitespace-nowrap text-slate-700">
            {account.dealCount}
          </span>
        ),
      },
      {
        key: "owner",
        header: "Account Owner",
        renderCell: (account) => (
          <span className="whitespace-nowrap text-slate-700">
            {account.owner?.name ?? "Unassigned"}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: "Created",
        sortKey: "createdAt",
        renderCell: (account) => (
          <time
            dateTime={account.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {new Date(account.createdAt).toLocaleDateString()}
          </time>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      caption="CRM Accounts directory"
      rows={accounts}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(account) => account.name}
      loading={loading}
      renderRowActions={(account) => (
        <Menu>
          <MenuTrigger
            aria-label={`Actions for ${account.name}`}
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
              render={<Link href={`/accounts/${account.id}`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <EyeIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              View Account
            </MenuItem>
            <MenuItem
              render={<Link href={`/accounts/${account.id}/edit`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              Modify Account
            </MenuItem>
            <MenuSeparator className="my-1 h-px bg-slate-100" />
            <MenuItem
              destructive
              onSelect={() => onRequestDelete(account)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
            >
              <MenuItemIcon>
                <Trash2Icon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              Delete Account
            </MenuItem>
          </MenuContent>
        </Menu>
      )}
      emptyState={
        <div className="space-y-2 py-4">
          <p className="text-sm font-medium text-slate-700">
            No accounts match your current filters.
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
              href="/accounts/new"
              className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
            >
              Create Account
            </Link>
          </div>
        </div>
      }
    />
  );
}
