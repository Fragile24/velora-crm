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
  formatCompanyRevenue,
  getCompanyTypeLabel,
  TYPE_BADGE_CLASSES,
} from "../companies.constants";
import type { CompanyRecord } from "../companies.types";

interface CompaniesTableProps {
  companies: CompanyRecord[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  onRequestDelete: (company: CompanyRecord) => void;
  loading?: boolean;
  onResetFilters?: () => void;
}

export function CompaniesTable({
  companies,
  selectedIds,
  onSelectedIdsChange,
  sortBy,
  sortOrder,
  onSortChange,
  onRequestDelete,
  loading,
  onResetFilters,
}: CompaniesTableProps) {
  const columns = useMemo<DataTableColumn<CompanyRecord>[]>(
    () => [
      {
        key: "name",
        header: "Company Name",
        sortKey: "name",
        renderCell: (company) => (
          <div className="min-w-44">
            <Link
              href={`/companies/${company.id}`}
              className="font-medium text-blue-700 hover:underline"
            >
              {company.name}
            </Link>
            {company.domain ? (
              <p className="truncate text-xs text-slate-500">
                {company.domain}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "type",
        header: "Type",
        sortKey: "type",
        renderCell: (company) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[company.type]}`}
          >
            {getCompanyTypeLabel(company.type)}
          </span>
        ),
      },
      {
        key: "industry",
        header: "Industry",
        sortKey: "industry",
        renderCell: (company) => (
          <span className="whitespace-nowrap text-slate-700">
            {company.industry ?? "—"}
          </span>
        ),
      },
      {
        key: "noOfEmployees",
        header: "Employees",
        sortKey: "noOfEmployees",
        align: "right",
        renderCell: (company) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {company.noOfEmployees !== null
              ? company.noOfEmployees.toLocaleString()
              : "—"}
          </span>
        ),
      },
      {
        key: "annualRevenue",
        header: "Annual Revenue",
        sortKey: "annualRevenue",
        align: "right",
        renderCell: (company) => (
          <span className="whitespace-nowrap font-mono text-xs text-slate-800">
            {formatCompanyRevenue(company.annualRevenue)}
          </span>
        ),
      },
      {
        key: "contactCount",
        header: "Contacts",
        align: "right",
        renderCell: (company) => (
          <span className="whitespace-nowrap text-slate-700">
            {company.contactCount}
          </span>
        ),
      },
      {
        key: "dealCount",
        header: "Deals",
        align: "right",
        renderCell: (company) => (
          <span className="whitespace-nowrap text-slate-700">
            {company.dealCount}
          </span>
        ),
      },
      {
        key: "owner",
        header: "Company Owner",
        renderCell: (company) => (
          <span className="whitespace-nowrap text-slate-700">
            {company.owner?.name ?? "Unassigned"}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: "Created",
        sortKey: "createdAt",
        renderCell: (company) => (
          <time
            dateTime={company.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {new Date(company.createdAt).toLocaleDateString()}
          </time>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      caption="CRM Companies directory"
      rows={companies}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(company) => company.name}
      loading={loading}
      renderRowActions={(company) => (
        <Menu>
          <MenuTrigger
            aria-label={`Actions for ${company.name}`}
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
              render={<Link href={`/companies/${company.id}`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <EyeIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              View Company
            </MenuItem>
            <MenuItem
              render={<Link href={`/companies/${company.id}/edit`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              Modify Company
            </MenuItem>
            <MenuSeparator className="my-1 h-px bg-slate-100" />
            <MenuItem
              destructive
              onSelect={() => onRequestDelete(company)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
            >
              <MenuItemIcon>
                <Trash2Icon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              Delete Company
            </MenuItem>
          </MenuContent>
        </Menu>
      )}
      emptyState={
        <div className="space-y-2 py-4">
          <p className="text-sm font-medium text-slate-700">
            No companies match your current filters.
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
              href="/companies/new"
              className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
            >
              Create Company
            </Link>
          </div>
        </div>
      }
    />
  );
}
