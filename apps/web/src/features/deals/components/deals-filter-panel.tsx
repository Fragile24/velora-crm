"use client";

import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input, InputClear, InputGroup } from "@ui-sdk/react/input";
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
  RotateCcwIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TenantMember } from "@/lib/tenant-context";
import { getDealStageOptions } from "../deals.constants";
import type {
  AccountOption,
  DealFilters,
  DealStage,
} from "../deals.types";

interface DealsFilterPanelProps {
  filters: DealFilters;
  members: TenantMember[];
  accountOptions: AccountOption[];
  onChange: (next: DealFilters) => void;
  onReset: () => void;
}

export function DealsFilterPanel({
  filters,
  members,
  accountOptions,
  onChange,
  onReset,
}: DealsFilterPanelProps) {
  const { tr, locale } = useI18n();
  const stageOptions = useMemo(() => getDealStageOptions(locale), [locale]);

  const ownerOptions = [
    { value: "__any__", label: tr("All Owners", "Tất cả người phụ trách") },
    ...members.map((member) => ({
      value: member.userId,
      label: member.name,
    })),
  ];

  const accountSelectOptions = [
    { value: "__any__", label: tr("All Accounts", "Tất cả công ty") },
    ...accountOptions.map((account) => ({
      value: account.id,
      label: account.name,
    })),
  ];

  const update = <K extends keyof DealFilters>(
    key: K,
    value: DealFilters[K],
  ) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <aside className="crm-surface-enter w-full shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:w-64">
      <search>
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {tr("Filter Deals", "Lọc cơ hội")}
          </h2>
          <Button
            onClick={onReset}
            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <RotateCcwIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tr("Reset", "Đặt lại")}</span>
          </Button>
        </div>

        <div className="space-y-4">
          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Search", "Tìm kiếm")}
            </FieldLabel>
            <InputGroup className="flex items-center rounded-md border border-slate-300 bg-white px-2.5 focus-within:border-blue-600 ">
              <SearchIcon
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <Input
                type="text"
                value={filters.search}
                onValueChange={(value) => update("search", value)}
                placeholder={tr(
                  "Deal, account, contact…",
                  "Cơ hội, công ty, liên hệ…",
                )}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="h-8 w-full border-0 bg-transparent px-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              <InputClear
                aria-label={tr("Clear search", "Xóa tìm kiếm")}
                className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-slate-700"
              >
                <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </InputClear>
            </InputGroup>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Stage", "Giai đoạn")}
            </FieldLabel>
            <Select
              multiple
              items={stageOptions}
              value={filters.stage}
              onValueChange={(next) => update("stage", next as DealStage[])}
              placeholder={tr("Any stage", "Mọi giai đoạn")}
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue
                  maxLabels={1}
                  getMoreLabel={(c) => tr(`+${c} more`, `+${c} khác`)}
                />
                <ChevronDownIcon
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {stageOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon
                        className="h-4 w-4 text-blue-700"
                        aria-hidden="true"
                      />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Deal Owner", "Người phụ trách")}
            </FieldLabel>
            <Select
              items={ownerOptions}
              value={filters.ownerId || "__any__"}
              onValueChange={(next) =>
                update("ownerId", next === "__any__" || !next ? "" : next)
              }
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue />
                <ChevronDownIcon
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className="min-w-52 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {ownerOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon
                        className="h-4 w-4 text-blue-700"
                        aria-hidden="true"
                      />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Account", "Công ty")}
            </FieldLabel>
            <Select
              items={accountSelectOptions}
              value={filters.accountId || "__any__"}
              onValueChange={(next) =>
                update("accountId", next === "__any__" || !next ? "" : next)
              }
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue />
                <ChevronDownIcon
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {accountSelectOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon
                        className="h-4 w-4 text-blue-700"
                        aria-hidden="true"
                      />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Min Value", "Giá trị tối thiểu")}
              </FieldLabel>
              <Input
                inputMode="numeric"
                value={filters.minValue}
                onValueChange={(value) => update("minValue", value)}
                placeholder="0"
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Max Value", "Giá trị tối đa")}
              </FieldLabel>
              <Input
                inputMode="numeric"
                value={filters.maxValue}
                onValueChange={(value) => update("maxValue", value)}
                placeholder={tr("Any", "Bất kỳ")}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Closing From", "Chốt từ ngày")}
              </FieldLabel>
              <Input
                type="date"
                value={filters.expectedCloseFrom}
                onValueChange={(value) => update("expectedCloseFrom", value)}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Closing To", "Chốt đến ngày")}
              </FieldLabel>
              <Input
                type="date"
                value={filters.expectedCloseTo}
                onValueChange={(value) => update("expectedCloseTo", value)}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
          </div>
        </div>
      </search>
    </aside>
  );
}
