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
  ACTIVITY_MODULE_CONFIG,
  formatActivityDate,
  formatActivityDateTime,
  getActivityPriorityLabel,
  getActivityStatusLabel,
  getCallDirectionLabel,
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
  loading?: boolean;
  onResetFilters?: () => void;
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
  loading,
  onResetFilters,
}: ActivitiesTableProps) {
  const config = ACTIVITY_MODULE_CONFIG[moduleType];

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
              {activity.accountName ?? "No account"}
            </p>
          </div>
        ),
      },
      {
        key: "related",
        header: "Related To",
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
        header: "Status",
        sortKey: "status",
        renderCell: (activity) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[activity.status]}`}
          >
            {getActivityStatusLabel(activity.status)}
          </span>
        ),
      },
      {
        key: "priority",
        header: "Priority",
        sortKey: "priority",
        renderCell: (activity) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${PRIORITY_BADGE_CLASSES[activity.priority]}`}
          >
            {getActivityPriorityLabel(activity.priority)}
          </span>
        ),
      },
    ];

    if (moduleType === "TASK") {
      base.push({
        key: "dueAt",
        header: "Due Date",
        sortKey: "dueAt",
        renderCell: (activity) => (
          <span className="whitespace-nowrap text-xs text-slate-600">
            {formatActivityDate(activity.dueAt)}
          </span>
        ),
      });
    } else if (moduleType === "MEETING") {
      base.push(
        {
          key: "startAt",
          header: "Start",
          sortKey: "startAt",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-xs text-slate-600">
              {formatActivityDateTime(activity.startAt)}
            </span>
          ),
        },
        {
          key: "endAt",
          header: "End",
          sortKey: "endAt",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-xs text-slate-600">
              {formatActivityDateTime(activity.endAt)}
            </span>
          ),
        },
        {
          key: "location",
          header: "Location",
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
          header: "Call Start",
          sortKey: "startAt",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-xs text-slate-600">
              {formatActivityDateTime(activity.startAt)}
            </span>
          ),
        },
        {
          key: "callDirection",
          header: "Direction",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-slate-700">
              {getCallDirectionLabel(activity.callDirection)}
            </span>
          ),
        },
        {
          key: "durationMinutes",
          header: "Duration",
          sortKey: "durationMinutes",
          align: "right",
          renderCell: (activity) => (
            <span className="whitespace-nowrap text-xs text-slate-600">
              {activity.durationMinutes !== null
                ? `${activity.durationMinutes} min`
                : "—"}
            </span>
          ),
        },
        {
          key: "callResult",
          header: "Result",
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
        header: "Assigned To",
        renderCell: (activity) => (
          <span className="whitespace-nowrap text-slate-700">
            {activity.owner?.name ?? "Unassigned"}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: "Created",
        sortKey: "createdAt",
        renderCell: (activity) => (
          <time
            dateTime={activity.createdAt}
            className="whitespace-nowrap text-xs text-slate-500"
          >
            {new Date(activity.createdAt).toLocaleDateString()}
          </time>
        ),
      },
    );

    return base;
  }, [config.basePath, config.subjectLabel, moduleType]);

  return (
    <DataTable
      caption={`CRM ${config.plural}`}
      rows={activities}
      columns={columns}
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      getRowLabel={(activity) => activity.subject}
      loading={loading}
      renderRowActions={(activity) => (
        <Menu>
          <MenuTrigger
            aria-label={`Actions for ${activity.subject}`}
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
              View {config.singular}
            </MenuItem>
            <MenuItem
              render={
                <Link href={`${config.basePath}/${activity.id}/edit`} />
              }
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
            >
              <MenuItemIcon>
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              Modify {config.singular}
            </MenuItem>
            <MenuSeparator className="my-1 h-px bg-slate-100" />
            <MenuItem
              destructive
              onSelect={() => onRequestDelete(activity)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 data-highlighted:bg-red-50"
            >
              <MenuItemIcon>
                <Trash2Icon className="h-4 w-4" aria-hidden="true" />
              </MenuItemIcon>
              Delete {config.singular}
            </MenuItem>
          </MenuContent>
        </Menu>
      )}
      emptyState={
        <div className="space-y-2 py-4">
          <p className="text-sm font-medium text-slate-700">
            No {config.plural.toLowerCase()} match your current filters.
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
              href={`${config.basePath}/new`}
              className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
            >
              Create {config.singular}
            </Link>
          </div>
        </div>
      }
    />
  );
}
