"use client";

import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@ui-sdk/react/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EllipsisIcon,
} from "lucide-react";

const PAGE_SIZE_OPTIONS = [
  { value: "10", label: "10 / page" },
  { value: "25", label: "25 / page" },
  { value: "50", label: "50 / page" },
  { value: "100", label: "100 / page" },
];

interface PaginationBarProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  entityLabel?: string;
}

export function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  entityLabel = "records",
}: PaginationBarProps) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-xs">
      <div className="flex flex-wrap items-center gap-4 text-slate-600 tabular-nums">
        <span>
          Showing <strong className="font-semibold text-slate-900">{start}–{end}</strong>{" "}
          of <strong className="font-semibold text-slate-900">{total}</strong>{" "}
          {entityLabel}
        </span>

        <Select
          items={PAGE_SIZE_OPTIONS}
          value={String(pageSize)}
          onValueChange={(next) => {
            if (typeof next === "string" && next) {
              onPageSizeChange(Number(next));
            }
          }}
        >
          <SelectTrigger
            aria-label="Records per page"
            className="inline-flex h-8 items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <SelectValue />
            <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          </SelectTrigger>
          <SelectContent className="min-w-28 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            {PAGE_SIZE_OPTIONS.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-slate-700 data-highlighted:bg-slate-100"
              >
                {option.label}
                <SelectItemIndicator>
                  <CheckIcon className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Pagination
        aria-label={`${entityLabel} pagination`}
        total={Math.max(1, total)}
        pageSize={pageSize}
        page={page}
        onPageChange={onPageChange}
      >
        <PaginationList className="flex items-center gap-1">
          {({ items }) => (
            <>
              <PaginationItem>
                <PaginationPrevious className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 data-disabled:opacity-40">
                  <ChevronLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </PaginationPrevious>
              </PaginationItem>

              {items.map((item) => (
                <PaginationItem key={item}>
                  {typeof item === "number" ? (
                    <PaginationLink
                      page={item}
                      className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-transparent px-2 text-xs font-medium text-slate-700 hover:bg-slate-100 data-current:border-blue-700 data-current:bg-blue-700 data-current:text-white"
                    />
                  ) : (
                    <PaginationEllipsis className="inline-flex h-8 w-8 items-center justify-center text-slate-400">
                      <EllipsisIcon className="h-4 w-4" aria-hidden="true" />
                    </PaginationEllipsis>
                  )}
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 data-disabled:opacity-40">
                  <span>Next</span>
                  <ChevronRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </PaginationNext>
              </PaginationItem>
            </>
          )}
        </PaginationList>
      </Pagination>
    </div>
  );
}
