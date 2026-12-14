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
import { CheckIcon, ChevronDownIcon, RotateCcwIcon, SearchIcon, XIcon } from "lucide-react";
import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TenantMember } from "@/lib/tenant-context";
import {
  EMPTY_LEAD_FILTERS,
  getLocalizedIndustryOptions,
  getLocalizedLeadRatingOptions,
  getLocalizedLeadSourceOptions,
  getLocalizedLeadStatusOptions,
} from "../leads.constants";
import type {
  LeadFilters,
  LeadRating,
  LeadSource,
  LeadStatus,
} from "../leads.types";

interface LeadsFilterPanelProps {
  filters: LeadFilters;
  members: TenantMember[];
  onChange: (next: LeadFilters) => void;
  onReset: () => void;
}

export function LeadsFilterPanel({
  filters,
  members,
  onChange,
  onReset,
}: LeadsFilterPanelProps) {
  const { tr, locale } = useI18n();

  const statusOptions = useMemo(
    () => getLocalizedLeadStatusOptions(locale),
    [locale],
  );
  const sourceOptions = useMemo(
    () => getLocalizedLeadSourceOptions(locale),
    [locale],
  );
  const ratingOptions = useMemo(
    () => getLocalizedLeadRatingOptions(locale),
    [locale],
  );
  const optOutOptions = useMemo(
    () => [
      { value: "__any__", label: tr("Any", "Tất cả") },
      { value: "false", label: tr("Subscribed (Opted In)", "Đang nhận email") },
      { value: "true", label: tr("Opted Out", "Từ chối nhận email") },
    ],
    [tr],
  );

  const ownerOptions = useMemo(
    () => [
      { value: "__any__", label: tr("All Owners", "Tất cả người phụ trách") },
      ...members.map((m) => ({ value: m.userId, label: m.name })),
    ],
    [members, tr],
  );

  const industryOptions = useMemo(
    () => [
      { value: "__any__", label: tr("All Industries", "Tất cả ngành nghề") },
      ...getLocalizedIndustryOptions(locale),
    ],
    [locale, tr],
  );

  const update = <K extends keyof LeadFilters>(key: K, value: LeadFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <aside className="crm-surface-enter w-full shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:w-64">
      <search>
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {tr("Filter Leads", "Lọc khách hàng tiềm năng")}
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
              <SearchIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <Input
                type="text"
                value={filters.search}
                onValueChange={(value) => update("search", value)}
                placeholder={tr("Name, company, email…", "Tên, công ty, email…")}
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
              {tr("Lead Status", "Trạng thái")}
            </FieldLabel>
            <Select
              multiple
              items={statusOptions}
              value={filters.leadStatus}
              onValueChange={(next) =>
                update("leadStatus", next as LeadStatus[])
              }
              placeholder={tr("Any status", "Mọi trạng thái")}
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue
                  maxLabels={1}
                  getMoreLabel={(c) => tr(`+${c} more`, `+${c} mục khác`)}
                />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {statusOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Lead Source", "Nguồn khách hàng")}
            </FieldLabel>
            <Select
              multiple
              items={sourceOptions}
              value={filters.leadSource}
              onValueChange={(next) =>
                update("leadSource", next as LeadSource[])
              }
              placeholder={tr("Any source", "Mọi nguồn")}
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue
                  maxLabels={1}
                  getMoreLabel={(c) => tr(`+${c} more`, `+${c} mục khác`)}
                />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {sourceOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Rating", "Đánh giá")}
            </FieldLabel>
            <Select
              multiple
              items={ratingOptions}
              value={filters.rating}
              onValueChange={(next) => update("rating", next as LeadRating[])}
              placeholder={tr("Any rating", "Mọi đánh giá")}
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue maxLabels={2} getMoreLabel={(c) => `+${c}`} />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-48 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {ratingOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Lead Owner", "Người phụ trách")}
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
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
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
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Industry", "Ngành nghề")}
            </FieldLabel>
            <Select
              items={industryOptions}
              value={filters.industry || "__any__"}
              onValueChange={(next) =>
                update("industry", next === "__any__" || !next ? "" : next)
              }
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-52 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {industryOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Email Opt Out", "Từ chối nhận email")}
            </FieldLabel>
            <Select
              items={optOutOptions}
              value={filters.emailOptOut || "__any__"}
              onValueChange={(next) =>
                update(
                  "emailOptOut",
                  next === "true" || next === "false" ? next : "",
                )
              }
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="min-w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {optOutOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Country", "Quốc gia")}
              </FieldLabel>
              <Input
                value={filters.country}
                onValueChange={(value) => update("country", value)}
                placeholder={tr("e.g. USA", "VD: Việt Nam")}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("City", "Thành phố")}
              </FieldLabel>
              <Input
                value={filters.city}
                onValueChange={(value) => update("city", value)}
                placeholder={tr("e.g. Austin", "VD: TP. Hồ Chí Minh")}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Min Revenue ($)", "Doanh thu tối thiểu ($)")}
              </FieldLabel>
              <Input
                inputMode="numeric"
                value={filters.minRevenue}
                onValueChange={(value) => update("minRevenue", value)}
                placeholder="0"
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Max Revenue ($)", "Doanh thu tối đa ($)")}
              </FieldLabel>
              <Input
                inputMode="numeric"
                value={filters.maxRevenue}
                onValueChange={(value) => update("maxRevenue", value)}
                placeholder={tr("Any", "Không giới hạn")}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
          </div>
        </div>
      </search>
    </aside>
  );
}

export { EMPTY_LEAD_FILTERS };
