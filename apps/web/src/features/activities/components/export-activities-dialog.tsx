"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, DownloadIcon, MinusIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { SortOrder } from "@/components/crm/data-table";
import { PlanUpgradeNotice } from "@/components/crm/plan-upgrade-notice";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  exportActivities,
  serializeActivityFilters,
} from "../activities.api";
import { getLocalizedActivityModuleConfig } from "../activities.constants";
import type {
  ActivityFilters,
  ActivityModuleType,
} from "../activities.types";

type ExportScope = "selected" | "filtered" | "all";

interface ExportActivitiesDialogProps {
  moduleType: ActivityModuleType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: string[];
  selectAllMatching: boolean;
  totalMatching: number;
  filters: ActivityFilters;
  sortBy: string;
  sortOrder: SortOrder;
  tenantSlug: string;
}

export function ExportActivitiesDialog({
  moduleType,
  open,
  onOpenChange,
  selectedIds,
  selectAllMatching,
  totalMatching,
  filters,
  sortBy,
  sortOrder,
  tenantSlug,
}: ExportActivitiesDialogProps) {
  const { hasFeature } = useTenant();
  const { tr, locale } = useI18n();
  const dataExportEnabled = hasFeature("dataExport");
  const config = useMemo(
    () => getLocalizedActivityModuleConfig(moduleType, locale),
    [moduleType, locale],
  );
  const hasSelection = selectedIds.length > 0 || selectAllMatching;
  const [scope, setScope] = useState<ExportScope>(
    hasSelection ? "selected" : "filtered",
  );
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [columns, setColumns] = useState<string[]>(config.coreExportKeys);
  const [error, setError] = useState<string | null>(null);

  const allColumnKeys = config.exportColumns.map((column) => column.key);
  const effectiveScope: ExportScope =
    scope === "selected" && !hasSelection ? "filtered" : scope;
  const selectedCount = selectAllMatching ? totalMatching : selectedIds.length;

  const handleExport = async () => {
    setError(null);
    if (columns.length === 0) {
      setError(
        tr(
          "Select at least one column to export.",
          "Chọn ít nhất một cột để xuất dữ liệu.",
        ),
      );
      return;
    }

    const target =
      effectiveScope === "selected" && !selectAllMatching
        ? { ids: selectedIds }
        : effectiveScope === "all"
          ? { selectAllMatching: true, filters: {} }
          : {
              selectAllMatching: true,
              filters: serializeActivityFilters(moduleType, filters),
            };

    try {
      const { filename } = await exportActivities(
        moduleType,
        { ...target, format, columns, sortBy, sortOrder },
        tenantSlug,
      );
      toast.success(
        tr(`${config.plural} exported`, `Đã xuất ${config.plural.toLowerCase()}`),
        {
          description: tr(`Downloaded ${filename}`, `Đã tải xuống ${filename}`),
        },
      );
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Export failed", "Xuất dữ liệu thất bại"),
      );
    }
  };

  if (!dataExportEnabled) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
        <DialogContent className="w-full max-w-lg p-6">
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
              <DownloadIcon className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
              {tr(
                `Export ${config.plural}`,
                `Xuất ${config.plural.toLowerCase()}`,
              )}
            </DialogTitle>
            <DialogClose
              aria-label={tr(
                "Close export modal",
                "Đóng hộp thoại xuất dữ liệu",
              )}
              className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
            >
              <XIcon className="h-4 w-4" aria-hidden="true" />
            </DialogClose>
          </div>
          <div className="mt-4">
            <PlanUpgradeNotice
              compact
              title={tr("CSV and JSON export", "Xuất dữ liệu CSV và JSON")}
              description={tr(
                "Exporting records is available on the Growth and Scale plans.",
                "Tính năng xuất bản ghi có trên gói Growth và Scale.",
              )}
              requiredPlanName="Growth"
            />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="flex max-h-[85vh] w-full max-w-2xl flex-col p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <DownloadIcon
                className="h-4 w-4 text-blue-700"
                aria-hidden="true"
              />
              {tr(
                `Export ${config.plural}`,
                `Xuất ${config.plural.toLowerCase()}`,
              )}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {tr(
                "Choose export scope, file format, and columns to include.",
                "Chọn phạm vi xuất, định dạng tệp và các cột cần đưa vào.",
              )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr(
              "Close export modal",
              "Đóng hộp thoại xuất dữ liệu",
            )}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="mt-5 flex-1 space-y-5 overflow-y-auto pr-1">
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {tr("Scope", "Phạm vi")}
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                {
                  value: "selected" as const,
                  label: tr(
                    `Selected (${selectedCount})`,
                    `Đã chọn (${selectedCount})`,
                  ),
                  disabled: !hasSelection,
                },
                {
                  value: "filtered" as const,
                  label: tr(
                    `Filtered view (${totalMatching})`,
                    `Theo bộ lọc hiện tại (${totalMatching})`,
                  ),
                  disabled: false,
                },
                {
                  value: "all" as const,
                  label: tr(
                    `All workspace ${config.plural.toLowerCase()}`,
                    `Tất cả ${config.plural.toLowerCase()} trong không gian làm việc`,
                  ),
                  disabled: false,
                },
              ].map((item) => (
                <label
                  key={item.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                    item.disabled
                      ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                      : effectiveScope === item.value
                        ? "border-blue-600 bg-blue-50 font-medium text-blue-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${moduleType}-export-scope`}
                    value={item.value}
                    disabled={item.disabled}
                    checked={effectiveScope === item.value}
                    onChange={() => setScope(item.value)}
                    className="accent-blue-700"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {tr("File Format", "Định dạng tệp")}
            </legend>
            <div className="flex gap-3">
              {(["csv", "json"] as const).map((fmt) => (
                <label
                  key={fmt}
                  className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                    format === fmt
                      ? "border-blue-600 bg-blue-50 font-medium text-blue-900"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${moduleType}-export-format`}
                    value={fmt}
                    checked={format === fmt}
                    onChange={() => setFormat(fmt)}
                    className="accent-blue-700"
                  />
                  <span>{fmt === "csv" ? "CSV (.csv)" : "JSON (.json)"}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {tr(
                  `Columns (${columns.length} / ${config.exportColumns.length})`,
                  `Cột dữ liệu (${columns.length} / ${config.exportColumns.length})`,
                )}
              </span>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setColumns(config.coreExportKeys)}
                  className="font-medium text-blue-700 hover:underline"
                >
                  {tr("Core Fields", "Trường cơ bản")}
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setColumns([...allColumnKeys])}
                  className="font-medium text-blue-700 hover:underline"
                >
                  {tr("All Fields", "Tất cả trường")}
                </button>
              </div>
            </div>

            <CheckboxGroup
              aria-label={tr("Export columns", "Các cột xuất dữ liệu")}
              value={columns}
              onValueChange={setColumns}
              allValues={[...allColumnKeys]}
            >
              <label className="mb-2 flex cursor-pointer items-center gap-2 border-b border-slate-100 pb-2 text-sm font-medium text-slate-800">
                <Checkbox
                  parent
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
                {tr("Select all columns", "Chọn tất cả cột")}
              </label>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                {config.exportColumns.map((column) => (
                  <label
                    key={column.key}
                    className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                  >
                    <Checkbox
                      value={column.key}
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-400 bg-white data-checked:border-blue-700 data-checked:bg-blue-700 data-checked:text-white"
                    >
                      <CheckboxIndicator>
                        <CheckIcon className="h-3 w-3" aria-hidden="true" />
                      </CheckboxIndicator>
                    </Checkbox>
                    <span className="truncate">{column.label}</span>
                  </label>
                ))}
              </div>
            </CheckboxGroup>
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            {tr("Cancel", "Hủy")}
          </DialogClose>
          <Button
            onClick={handleExport}
            pendingAnnouncement={tr("Exporting records", "Đang xuất dữ liệu")}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 data-pending:opacity-60"
          >
            <DownloadIcon className="h-4 w-4" aria-hidden="true" />
            <span>
              {tr(
                `Download ${format.toUpperCase()}`,
                `Tải xuống ${format.toUpperCase()}`,
              )}
            </span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
