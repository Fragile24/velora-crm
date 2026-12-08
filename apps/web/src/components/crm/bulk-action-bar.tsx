"use client";

import { Button } from "@ui-sdk/react/button";
import { XIcon } from "lucide-react";
import type { ReactNode } from "react";

interface BulkActionBarProps {
  selectedCount: number;
  pageCount: number;
  totalMatching: number;
  selectAllMatching: boolean;
  onSelectAllMatching: (next: boolean) => void;
  onClearSelection: () => void;
  entityLabel?: string;
  children: ReactNode;
}

export function BulkActionBar({
  selectedCount,
  pageCount,
  totalMatching,
  selectAllMatching,
  onSelectAllMatching,
  onClearSelection,
  entityLabel = "records",
  children,
}: BulkActionBarProps) {
  if (selectedCount === 0 && !selectAllMatching) {
    return null;
  }

  const effectiveCount = selectAllMatching ? totalMatching : selectedCount;
  const canExpandToAll =
    !selectAllMatching && selectedCount === pageCount && totalMatching > pageCount;

  return (
    <div
      role="region"
      aria-label="Bulk selection actions"
      className="crm-surface-enter flex flex-col gap-2 rounded-xl border border-blue-200 bg-blue-50/90 px-4 py-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-sm text-blue-950">
          <span className="font-semibold">
            {effectiveCount} {entityLabel} selected
          </span>
          <Button
            onClick={onClearSelection}
            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-blue-800 hover:bg-blue-100"
          >
            <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>

      {canExpandToAll ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-blue-200/70 pt-2 text-xs text-blue-900">
          <span>All {pageCount} {entityLabel} on this page are selected.</span>
          <button
            type="button"
            onClick={() => onSelectAllMatching(true)}
            className="font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900"
          >
            Select all {totalMatching} matching {entityLabel}
          </button>
        </div>
      ) : null}

      {selectAllMatching ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-blue-200/70 pt-2 text-xs text-blue-900">
          <span>All {totalMatching} matching {entityLabel} across all pages are selected.</span>
          <button
            type="button"
            onClick={onClearSelection}
            className="font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900"
          >
            Clear selection
          </button>
        </div>
      ) : null}
    </div>
  );
}
