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
  formatActivityDate,
  getActivityPriorityLabel,
  getActivityStatusLabel,
  getCallDirectionLabel,
  getLocalizedActivityModuleConfig,
  PRIORITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from "../activities.constants";
import type { ActivityModuleType, ActivityRecord } from "../activities.types";

interface ActivitiesTableProps {
  moduleType: ActivityModuleType;
  activities: ActivityRecord[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  onRequestDelete: (activity: ActivityRecord) => void;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  loading?: boolean;
  onResetFilters?: () => void;
  topBar?: ReactNode;
}

export function ActivitiesTable({
  moduleType,
  activities,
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
}: ActivitiesTableProps) {
  const { tr, locale, formatDate, formatDateTime } = useI18n();
  const config = useMemo(
    () => getLocalizedActivityModuleConfig(moduleType, locale),
    [moduleType, locale],
  );

  const columns = useMemo<DataTableColumn<ActivityRecord>[]>(() => {
    const base: DataTableColumn<ActivityRecord>[] = [
      {
        key: "subject",
        header: config.subjectLabel,
        sortKey: "subject",
        renderCell: (activity) => (
          <div className="min-w-52">
            <Link
              href={`${config.basePath}/${activity.id}`}
              className="font-medium text-blue-700 hover:underline"
            >
              {activity.subject}
            </Link>
            <p className="truncate text-xs text-slate-500">
              {activity.accountName ?? tr("No account", "Chưa gắn công ty")}
            </p>
          </div>
        ),
      },
      {
        key: "related",
        header: tr("Related To", "Liên quan đến"),
        renderCell: (activity) => (
          <div className="min-w-40">
            <p className="text-slate-700">{activity.contactName ?? "—"}</p>
            {activity.dealTitle ? (
              <p className="truncate text-xs text-slate-500">
                {activity.dealTitle}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "status",
        header: tr("Status", "Trạng thái"),
        sortKey: "status",
        renderCell: (activity) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[activity.status]}`}
          >
            {getActivityStatusLabel(activity.status, locale)}
          </span>
        ),
      },
      {
        key: "priority",
        header: tr("Priority", "Mức ưu tiên"),
        sortKey: "priority",
        renderCell: (activity) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${PRIORITY_BADGE_CLASSES[activity.priority]}`}
          >
            {getActivityPriorityLabel(activity.priority, locale)}
          </span>
        ),
      },
    ];

    if (moduleType === "TASK") {
      base.push({
        key: "dueAt",
        header: tr("Due Date", "Hạn hoàn thành"),
        sortKey: "dueAt",
        renderCell: (activity) => (
          <span className="whitespace-nowrap text-xs text-slate-600">
            {activity.dueAt ? formatActivityDate(activity.dueAt, locale) : "-"}
          </span>
        ),
      });
    } else if (moduleType === "MEETING") {
      base.push(
        {
          key: "startAt",
          header: tr("Start", "Bắt đầu"),
          sortKey: "startAt",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-xs text-slate-600">
              {activity.startAt ? formatDateTime(activity.startAt) : "—"}
            </span>
          ),
        },
        {
          key: "endAt",
          header: tr("End", "Kết thúc"),
          sortKey: "endAt",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-xs text-slate-600">
              {activity.endAt ? formatDateTime(activity.endAt) : "—"}
            </span>
          ),
        },
        {
          key: "location",
          header: tr("Location", "Địa điểm"),
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-slate-700">
              {activity.location ?? "—"}
            </span>
          ),
        },
      );
    } else {
      base.push(
        {
          key: "startAt",
          header: tr("Call Start", "Thời điểm gọi"),
          sortKey: "startAt",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-xs text-slate-600">
              {activity.startAt ? formatDateTime(activity.startAt) : "—"}
            </span>
          ),
        },
        {
          key: "callDirection",
          header: tr("Direction", "Hướng gọi"),
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-slate-700">
              {getCallDirectionLabel(activity.callDirection, locale)}
            </span>
          ),
        },
        {
          key: "durationMinutes",
          header: tr("Duration", "Thời lượng"),
          sortKey: "durationMinutes",
          align: "right",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-xs text-slate-600">
              {activity.durationMinutes !== null
                ? tr(
                    `${activity.durationMinutes} min`,
                    `${activity.durationMinutes} phút`,
                  )
                : "—"}
            </span>
          ),
        },
        {
          key: "callResult",
          header: tr("Result", "Kết quả"),
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-slate-700">
              {activity.callResult ?? "—"}
            </span>
          ),
        },
      );
    }

    base.push(
      {
        key: "owner",
        header: tr("Assigned To", "Người phụ trách"),
        renderCell: (activity) => (
          <span className="whitespace-nowrap text-slate-700">
            {activity.owner?.name ?? tr("Unassigned", "Chưa phân công")}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: tr("Created", "Ngày tạo"),
        sortKey: "createdAt",
        renderCell: (activity) => (
          <time
            dateTime={activity.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {formatDate(activity.createdAt)}
          </time>
        ),
      },
    );

    return base;
  }, [
    config.basePath,
    config.subjectLabel,
    formatDate,
    formatDateTime,
    locale,
    moduleType,
    tr,
  ]);

  return (
    <DataTable
      caption={tr(`CRM ${config.plural}`, `Danh sách ${config.plural.toLowerCase()}`)}
      rows={activities}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(activity) => activity.subject}
      loading={loading}
      topBar={topBar}
      renderRowActions={(activity) => (
        <Menu>
          <MenuTrigger
            aria-label={tr(
              `Actions for ${activity.subject}`,
              `Thao tác cho ${activity.subject}`,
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
              render={<Link href={`${config.basePath}/${activity.id}`} />}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <EyeIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              {tr(
                `View ${config.singular}`,
                `Xem ${config.singular.toLowerCase()}`,
              )}
            </MenuItem>
            {canUpdate ? (
              <MenuItem
                render={
                  <Link href={`${config.basePath}/${activity.id}/edit`} />
                }
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
              >
                <MenuItemIcon>
                  <PencilIcon className="h-4 w-4" aria-hidden="true" />
                </MenuItemIcon>
                {tr(
                  `Modify ${config.singular}`,
                  `Chỉnh sửa ${config.singular.toLowerCase()}`,
                )}
              </MenuItem>
            ) : null}
            {canDelete ? (
              <>
                <MenuSeparator className="my-1 h-px bg-slate-100" />
                <MenuItem
                  destructive
                  onSelect={() => onRequestDelete(activity)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
                >
                  <MenuItemIcon>
                    <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                  </MenuItemIcon>
                  {tr(
                    `Delete ${config.singular}`,
                    `Xóa ${config.singular.toLowerCase()}`,
                  )}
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
              `No ${config.plural.toLowerCase()} match your current filters.`,
              `Không có ${config.plural.toLowerCase()} nào khớp với bộ lọc hiện tại.`,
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
                href={`${config.basePath}/new`}
                className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
              >
                {tr(
                  `Create ${config.singular}`,
                  `Tạo ${config.singular.toLowerCase()}`,
                )}
              </Link>
            ) : null}
          </div>
        </div>
      }
    />
  );
}
