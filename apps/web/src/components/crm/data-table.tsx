"use client";

import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox";
import { ArrowUpIcon, CheckIcon, MinusIcon } from "lucide-react";
import { useCallback, useId, useMemo, type ReactNode } from "react";

export type SortOrder = "asc" | "desc";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortKey?: string;
  align?: "left" | "right";
  widthClass?: string;
  renderCell: (row: T) => ReactNode;
}

interface DataTableProps<T extends { id: string }> {
  caption: string;
  rows: T[];
  columns: DataTableColumn<T>[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  sortBy: string;
  sortOrder: SortOrder;
  onSortChange: (sortKey: string) => void;
  getRowLabel: (row: T) => string;
  renderRowActions?: (row: T) => ReactNode;
  loading?: boolean;
  emptyState?: ReactNode;
  selectable?: boolean;
}

export function DataTable<T extends { id: string }>({
  caption,
  rows,
  columns,
  selectedIds,
  onSelectedIdsChange,
  sortBy,
  sortOrder,
  onSortChange,
  getRowLabel,
  renderRowActions,
  loading,
  emptyState,
  selectable = true,
}: DataTableProps<T>) {
  const captionId = useId();
  const pageIds = useMemo(() => rows.map((row) => row.id), [rows]);
  const pageIdSet = useMemo(() => new Set(pageIds), [pageIds]);
  const selectedOnPage = useMemo(
    () => selectedIds.filter((id) => pageIdSet.has(id)),
    [selectedIds, pageIdSet],
  );
  const selectedSet = useMemo(
    () => new Set(selectedOnPage),
    [selectedOnPage],
  );

  const handleGroupChange = useCallback(
    (nextPageSelected: string[]) => {
      const otherPageSelected = selectedIds.filter(
        (id) => !pageIdSet.has(id),
      );
      onSelectedIdsChange([...otherPageSelected, ...nextPageSelected]);
    },
    [onSelectedIdsChange, pageIdSet, selectedIds],
  );

  const activeColumn = columns.find((col) => col.sortKey === sortBy);
  const sortAnnouncement = activeColumn
    ? `Sorted by ${activeColumn.header}, ${sortOrder === "asc" ? "ascending" : "descending"}, ${rows.length} rows on this page`
    : "";

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div role="status" className="visually-hidden">
        {sortAnnouncement}
      </div>

      <CheckboxGroup
        aria-label={caption}
        value={selectedOnPage}
        onValueChange={handleGroupChange}
        allValues={pageIds}
      >
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="crm-table-wrapper"
        >
          <table className="crm-table">
            <caption id={captionId} className="visually-hidden">
              {caption}
            </caption>
            <thead>
              <tr>
                {selectable ? (
                  <th scope="col" className="w-11">
                    <Checkbox
                      parent
                      aria-label="Select all rows on this page"
                      disabled={rows.length === 0}
                      className="flex h-4 w-4 items-center justify-center rounded border border-slate-400 bg-white data-checked:border-blue-700 data-checked:bg-blue-700 data-checked:text-white data-indeterminate:border-blue-700 data-indeterminate:bg-blue-700 data-indeterminate:text-white"
                    >
                      <CheckboxIndicator>
                        {(state) =>
                          state.indeterminate ? (
                            <MinusIcon className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <CheckIcon className="h-3 w-3" aria-hidden="true" />
                          )
                        }
                      </CheckboxIndicator>
                    </Checkbox>
                  </th>
                ) : null}

                {columns.map((column) => {
                  const isSorted = column.sortKey && column.sortKey === sortBy;
                  const ariaSort = isSorted
                    ? sortOrder === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined;

                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={ariaSort}
                      className={column.widthClass}
                    >
                      {column.sortKey ? (
                        <button
                          type="button"
                          aria-label={`Sort by ${column.header}`}
                          onClick={() => onSortChange(column.sortKey!)}
                          className={
                            column.align === "right" ? "justify-end" : ""
                          }
                        >
                          <span>{column.header}</span>
                          <ArrowUpIcon
                            className="sort-icon h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      ) : (
                        column.header
                      )}
                    </th>
                  );
                })}

                {renderRowActions ? (
                  <th scope="col" className="w-16 text-right">
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>

            <tbody>
              {loading && rows.length === 0 ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={`skeleton-${index}`}>
                    <td
                      colSpan={
                        columns.length +
                        (renderRowActions ? 1 : 0) +
                        (selectable ? 1 : 0)
                      }
                      className="py-3"
                    >
                      <div className="h-5 w-full animate-pulse rounded bg-[var(--surface-muted)]" />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      columns.length +
                      (renderRowActions ? 1 : 0) +
                      (selectable ? 1 : 0)
                    }
                    className="py-12 text-center"
                  >
                    {emptyState ?? (
                      <p className="text-sm text-slate-500">No records found.</p>
                    )}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const isSelected = selectedSet.has(row.id);
                  return (
                    <tr key={row.id} data-selected={isSelected || undefined}>
                      {selectable ? (
                        <td>
                          <Checkbox
                            value={row.id}
                            aria-label={`Select ${getRowLabel(row)}`}
                            className="flex h-4 w-4 items-center justify-center rounded border border-slate-400 bg-white data-checked:border-blue-700 data-checked:bg-blue-700 data-checked:text-white"
                          >
                            <CheckboxIndicator>
                              <CheckIcon className="h-3 w-3" aria-hidden="true" />
                            </CheckboxIndicator>
                          </Checkbox>
                        </td>
                      ) : null}

                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={
                            column.align === "right" ? "text-right" : undefined
                          }
                        >
                          {column.renderCell(row)}
                        </td>
                      ))}

                      {renderRowActions ? (
                        <td className="text-right">{renderRowActions(row)}</td>
                      ) : null}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CheckboxGroup>
    </div>
  );
}
