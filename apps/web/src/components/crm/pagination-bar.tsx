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
import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";

const PAGE_SIZE_VALUES = ["10", "25", "50", "100"] as const;

const ENTITY_LABELS_VI: Record<string, string> = {
  lead: "khách hàng tiềm năng",
  leads: "khách hàng tiềm năng",
  contact: "liên hệ",
  contacts: "liên hệ",
  account: "tổ chức",
  accounts: "tổ chức",
  deal: "cơ hội",
  deals: "cơ hội",
  task: "công việc",
  tasks: "công việc",
  meeting: "cuộc họp",
  meetings: "cuộc họp",
  call: "cuộc gọi",
  calls: "cuộc gọi",
  campaign: "chiến dịch",
  campaigns: "chiến dịch",
  document: "tài liệu",
  documents: "tài liệu",
  note: "ghi chú",
  notes: "ghi chú",
  record: "bản ghi",
  records: "bản ghi",
  member: "thành viên",
  members: "thành viên",
  invitation: "lời mời",
  invitations: "lời mời",
  event: "sự kiện",
  events: "sự kiện",
  activity: "hoạt động",
  activities: "hoạt động",
};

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
  const { tr, locale } = useI18n();
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  const normalizedEntity = entityLabel.trim().toLowerCase();
  const localizedEntityLabel =
    locale === "vi"
      ? (ENTITY_LABELS_VI[normalizedEntity] ?? entityLabel)
      : entityLabel;

  const pageSizeOptions = useMemo(
    () =>
      PAGE_SIZE_VALUES.map((value) => ({
        value,
        label: tr(`${value} / page`, `${value} / trang`),
      })),
    [tr],
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-xs">
      <div className="flex flex-wrap items-center gap-4 text-slate-600 tabular-nums">
        <span>
          {locale === "vi" ? (
            <>
              Hiển thị{" "}
              <strong className="font-semibold text-slate-900">
                {start}–{end}
              </strong>{" "}
              trong tổng số{" "}
              <strong className="font-semibold text-slate-900">{total}</strong>{" "}
              {localizedEntityLabel}
            </>
          ) : (
            <>
              Showing{" "}
              <strong className="font-semibold text-slate-900">
                {start}–{end}
              </strong>{" "}
              of{" "}
              <strong className="font-semibold text-slate-900">{total}</strong>{" "}
              {localizedEntityLabel}
            </>
          )}
        </span>

        <Select
          items={pageSizeOptions}
          value={String(pageSize)}
          onValueChange={(next) => {
            if (typeof next === "string" && next) {
              onPageSizeChange(Number(next));
            }
          }}
        >
          <SelectTrigger
            aria-label={tr("Records per page", "Số bản ghi mỗi trang")}
            className="inline-flex h-8 items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <SelectValue />
            <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          </SelectTrigger>
          <SelectContent className="min-w-28 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            {pageSizeOptions.map((option) => (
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
        aria-label={tr(
          `${localizedEntityLabel} pagination`,
          `Phân trang ${localizedEntityLabel}`,
        )}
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
                  <span>{tr("Prev", "Trước")}</span>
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
                  <span>{tr("Next", "Sau")}</span>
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
