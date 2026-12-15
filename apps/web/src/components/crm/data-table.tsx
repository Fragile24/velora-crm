"use client";

import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox";
import { ArrowUpIcon, CheckIcon, MinusIcon } from "lucide-react";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useI18n } from "@/lib/i18n/i18n-context";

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
  topBar?: ReactNode;
}

interface DataTableRowProps<T extends { id: string }> {
  row: T;
  rowIndex: number;
  isSelected: boolean;
  columns: DataTableColumn<T>[];
  selectable: boolean;
  selectLabelPrefix: string;
  getRowLabel: (row: T) => string;
  renderRowActions?: (row: T) => ReactNode;
  onSelectCellClick: (
    rowIndex: number,
    rowId: string,
    isSelected: boolean,
    event: MouseEvent<HTMLTableCellElement>,
  ) => void;
}

function DataTableRowInner<T extends { id: string }>({
  row,
  rowIndex,
  isSelected,
  columns,
  selectable,
  selectLabelPrefix,
  getRowLabel,
  renderRowActions,
  onSelectCellClick,
}: DataTableRowProps<T>) {
  return (
    <tr data-selected={isSelected || undefined}>
      {selectable ? (
        <td
          className="crm-select-cell"
          onMouseDown={(event) => {
            if (event.shiftKey) {
              event.preventDefault();
            }
          }}
          onClickCapture={(event) =>
            onSelectCellClick(rowIndex, row.id, isSelected, event)
          }
        >
          <Checkbox
            value={row.id}
            aria-label={`${selectLabelPrefix} ${getRowLabel(row)}`}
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
          className={column.align === "right" ? "text-right" : undefined}
        >
          {column.renderCell(row)}
        </td>
      ))}

      {renderRowActions ? (
        <td className="text-right">{renderRowActions(row)}</td>
      ) : null}
    </tr>
  );
}

const DataTableRow = memo(
  DataTableRowInner,
  (prev, next) =>
    prev.row === next.row &&
    prev.rowIndex === next.rowIndex &&
    prev.isSelected === next.isSelected &&
    prev.columns === next.columns &&
    prev.selectable === next.selectable &&
    prev.selectLabelPrefix === next.selectLabelPrefix &&
    prev.onSelectCellClick === next.onSelectCellClick &&
    prev.renderRowActions === next.renderRowActions &&
    prev.getRowLabel === next.getRowLabel,
) as typeof DataTableRowInner;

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
  topBar,
}: DataTableProps<T>) {
  const { tr } = useI18n();
  const captionId = useId();
  const selectLabelPrefix = tr("Select", "Chọn");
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

  const lastAnchorIndexRef = useRef<number | null>(null);
  useEffect(() => {
    lastAnchorIndexRef.current = null;
  }, [pageIds]);
  const selectionRef = useRef({
    pageIds,
    selectedIds,
    onSelectedIdsChange,
  });
  useEffect(() => {
    selectionRef.current = { pageIds, selectedIds, onSelectedIdsChange };
  }, [onSelectedIdsChange, pageIds, selectedIds]);

  const handleGroupChange = useCallback(
    (nextPageSelected: string[]) => {
      const otherPageSelected = selectedIds.filter(
        (id) => !pageIdSet.has(id),
      );
      onSelectedIdsChange([...otherPageSelected, ...nextPageSelected]);
    },
    [onSelectedIdsChange, pageIdSet, selectedIds],
  );

  const handleSelectCellClick = useCallback(
    (
      rowIndex: number,
      rowId: string,
      isSelected: boolean,
      event: MouseEvent<HTMLTableCellElement>,
    ) => {
      const target = event.target as HTMLElement;
      const clickedCheckbox = Boolean(target.closest('[data-slot="checkbox"]'));

      if (event.shiftKey && lastAnchorIndexRef.current !== null) {
        if (clickedCheckbox) {
          event.preventDefault();
          event.stopPropagation();
        }
        const {
          pageIds: currentPageIds,
          selectedIds: currentSelected,
          onSelectedIdsChange: emit,
        } = selectionRef.current;
        const start = Math.min(lastAnchorIndexRef.current, rowIndex);
        const end = Math.max(lastAnchorIndexRef.current, rowIndex);
        const rangeIds = currentPageIds.slice(start, end + 1);
        const nextSet = new Set(currentSelected);
        if (isSelected) {
          for (const id of rangeIds) nextSet.delete(id);
        } else {
          for (const id of rangeIds) nextSet.add(id);
        }
        lastAnchorIndexRef.current = rowIndex;
        emit(Array.from(nextSet));
        return;
      }

      lastAnchorIndexRef.current = rowIndex;

      if (!clickedCheckbox) {
        const { selectedIds: currentSelected, onSelectedIdsChange: emit } =
          selectionRef.current;
        if (isSelected) {
          emit(currentSelected.filter((id) => id !== rowId));
        } else {
          emit([...currentSelected, rowId]);
        }
      }
    },
    [],
  );

  const activeColumn = columns.find((col) => col.sortKey === sortBy);
  const sortAnnouncement = activeColumn
    ? tr(
        `Sorted by ${activeColumn.header}, ${sortOrder === "asc" ? "ascending" : "descending"}, ${rows.length} rows on this page`,
        `Đang sắp xếp theo ${activeColumn.header}, ${sortOrder === "asc" ? "tăng dần" : "giảm dần"}, ${rows.length} dòng trên trang này`,
      )
    : "";

  return (
    <div className="crm-table-card relative overflow-clip rounded-xl border border-slate-200 bg-white shadow-xs">
      <div role="status" className="visually-hidden">
        {sortAnnouncement}
      </div>

      {topBar}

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
                      aria-label={tr(
                        "Select all rows on this page",
                        "Chọn tất cả dòng trên trang này",
                      )}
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
                          aria-label={tr(
                            `Sort by ${column.header}`,
                            `Sắp xếp theo ${column.header}`,
                          )}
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
                    {tr("Actions", "Thao tác")}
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
                      <p className="text-sm text-slate-500">
                        {tr("No records found.", "Không tìm thấy bản ghi nào.")}
                      </p>
                    )}
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <DataTableRow
                    key={row.id}
                    row={row}
                    rowIndex={index}
                    isSelected={selectedSet.has(row.id)}
                    columns={columns}
                    selectable={selectable}
                    selectLabelPrefix={selectLabelPrefix}
                    getRowLabel={getRowLabel}
                    renderRowActions={renderRowActions}
                    onSelectCellClick={handleSelectCellClick}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </CheckboxGroup>
    </div>
  );
}
