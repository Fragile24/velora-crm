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
  getDepartmentLabel,
  getStatusLabel,
  STATUS_BADGE_CLASSES,
} from "../contacts.constants";
import type { ContactRecord } from "../contacts.types";

interface ContactsTableProps {
  contacts: ContactRecord[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  onRequestDelete: (contact: ContactRecord) => void;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  loading?: boolean;
  onResetFilters?: () => void;
  topBar?: ReactNode;
}

export function ContactsTable({
  contacts,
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
}: ContactsTableProps) {
  const { tr, locale, formatDate } = useI18n();

  const columns = useMemo<DataTableColumn<ContactRecord>[]>(
    () => [
      {
        key: "lastName",
        header: tr("Contact Name", "Tên liên hệ"),
        sortKey: "lastName",
        renderCell: (contact) => (
          <div className="flex min-w-44 items-center gap-2.5">
            <CrmAvatar
              src={contact.avatarUrl}
              name={contact.fullName}
              size="xs"
            />
            <div className="min-w-0">
              <Link
                href={`/contacts/${contact.id}`}
                className="font-medium text-blue-700 hover:underline"
              >
                {contact.fullName}
              </Link>
              {contact.title ? (
                <p className="truncate text-xs text-slate-500">
                  {contact.title}
                </p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        key: "account",
        header: tr("Account", "Công ty"),
        renderCell: (contact) => (
          <div className="min-w-36">
            <p className="font-medium text-slate-900">
              {contact.accountName ?? "—"}
            </p>
            {contact.department ? (
              <p className="text-xs text-slate-500">
                {getDepartmentLabel(contact.department, locale)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "email",
        header: tr("Email", "Email"),
        sortKey: "email",
        renderCell: (contact) => (
          <div className="flex items-center gap-1.5 text-slate-700">
            <span className="max-w-48 truncate">{contact.email}</span>
            {contact.emailOptOut ? (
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
        renderCell: (contact) => (
          <span className="whitespace-nowrap text-slate-700">
            {contact.phone ?? contact.mobile ?? "—"}
          </span>
        ),
      },
      {
        key: "status",
        header: tr("Status", "Trạng thái"),
        sortKey: "status",
        renderCell: (contact) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[contact.status]}`}
          >
            {getStatusLabel(contact.status, locale)}
          </span>
        ),
      },
      {
        key: "department",
        header: tr("Department", "Phòng ban"),
        sortKey: "department",
        renderCell: (contact) => (
          <span className="whitespace-nowrap text-slate-700">
            {contact.department
              ? getDepartmentLabel(contact.department, locale)
              : "—"}
          </span>
        ),
      },
      {
        key: "owner",
        header: tr("Contact Owner", "Người phụ trách"),
        renderCell: (contact) => (
          <span className="whitespace-nowrap text-slate-700">
            {contact.owner?.name ?? tr("Unassigned", "Chưa phân công")}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: tr("Created", "Ngày tạo"),
        sortKey: "createdAt",
        renderCell: (contact) => (
          <time
            dateTime={contact.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {formatDate(contact.createdAt)}
          </time>
        ),
      },
    ],
    [tr, locale, formatDate],
  );

  return (
    <DataTable
      caption={tr("CRM Contacts directory", "Danh sách liên hệ CRM")}
      rows={contacts}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(contact) =>
        `${contact.fullName} (${contact.accountName ?? tr("No account", "Chưa có công ty")})`
      }
      loading={loading}
      topBar={topBar}
      renderRowActions={(contact) => (
        <Menu>
          <MenuTrigger
            aria-label={tr(
              `Actions for ${contact.fullName}`,
              `Thao tác cho ${contact.fullName}`,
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
              render={<Link href={`/contacts/${contact.id}`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <EyeIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              {tr("View Contact", "Xem liên hệ")}
            </MenuItem>
            {canUpdate ? (
              <MenuItem
                render={<Link href={`/contacts/${contact.id}/edit`} />}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <PencilIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                {tr("Modify Contact", "Chỉnh sửa liên hệ")}
              </MenuItem>
            ) : null}
            {canDelete ? (
              <>
                <MenuSeparator className="my-1 h-px bg-slate-100" />
                <MenuItem
                  destructive
                  onSelect={() => onRequestDelete(contact)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
                >
                  <MenuItemIcon>
                    <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                  </MenuItemIcon>
                  {tr("Delete Contact", "Xóa liên hệ")}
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
              "No contacts match your current filters.",
              "Không có liên hệ nào khớp với bộ lọc hiện tại.",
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
                href="/contacts/new"
                className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
              >
                {tr("Create Contact", "Tạo liên hệ")}
              </Link>
            ) : null}
          </div>
        </div>
      }
    />
  );
}
