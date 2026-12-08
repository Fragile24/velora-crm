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
import type { TenantMember } from "@/lib/tenant-context";
import {
  EMPTY_LEAD_FILTERS,
  INDUSTRY_OPTIONS,
  LEAD_RATING_OPTIONS,
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_OPTIONS,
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

const OPT_OUT_OPTIONS = [
  { value: "__any__", label: "Any" },
  { value: "false", label: "Subscribed (Opted In)" },
  { value: "true", label: "Opted Out" },
];

export function LeadsFilterPanel({
  filters,
  members,
  onChange,
  onReset,
}: LeadsFilterPanelProps) {
  const ownerOptions = [
    { value: "__any__", label: "All Owners" },
    ...members.map((m) => ({ value: m.userId, label: m.name })),
  ];

  const industryOptions = [
    { value: "__any__", label: "All Industries" },
    ...INDUSTRY_OPTIONS.map((industry) => ({
      value: industry,
      label: industry,
    })),
  ];

  const update = <K extends keyof LeadFilters>(key: K, value: LeadFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <aside className="crm-surface-enter w-full shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:w-64">
      <search>
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">Filter Leads</h2>
          <Button
            onClick={onReset}
            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <RotateCcwIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>

        <div className="space-y-4">
          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              Search
            </FieldLabel>
            <InputGroup className="flex items-center rounded-md border border-slate-300 bg-white px-2.5 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20">
              <SearchIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <Input
                type="search"
                value={filters.search}
                onValueChange={(value) => update("search", value)}
                placeholder="Name, company, email…"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="h-8 w-full border-0 bg-transparent px-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              <InputClear
                aria-label="Clear search"
                className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-slate-700"
              >
                <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </InputClear>
            </InputGroup>
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              Lead Status
            </FieldLabel>
            <Select
              multiple
              items={LEAD_STATUS_OPTIONS}
              value={filters.leadStatus}
              onValueChange={(next) =>
                update("leadStatus", next as LeadStatus[])
              }
              placeholder="Any status"
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue maxLabels={1} getMoreLabel={(c) => `+${c} more`} />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {LEAD_STATUS_OPTIONS.map((option) => (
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
              Lead Source
            </FieldLabel>
            <Select
              multiple
              items={LEAD_SOURCE_OPTIONS}
              value={filters.leadSource}
              onValueChange={(next) =>
                update("leadSource", next as LeadSource[])
              }
              placeholder="Any source"
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue maxLabels={1} getMoreLabel={(c) => `+${c} more`} />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {LEAD_SOURCE_OPTIONS.map((option) => (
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
              Rating
            </FieldLabel>
            <Select
              multiple
              items={LEAD_RATING_OPTIONS}
              value={filters.rating}
              onValueChange={(next) => update("rating", next as LeadRating[])}
              placeholder="Any rating"
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue maxLabels={2} getMoreLabel={(c) => `+${c}`} />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-48 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {LEAD_RATING_OPTIONS.map((option) => (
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
              Lead Owner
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
              Industry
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
              Email Opt Out
            </FieldLabel>
            <Select
              items={OPT_OUT_OPTIONS}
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
                {OPT_OUT_OPTIONS.map((option) => (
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
                Country
              </FieldLabel>
              <Input
                value={filters.country}
                onValueChange={(value) => update("country", value)}
                placeholder="e.g. USA"
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                City
              </FieldLabel>
              <Input
                value={filters.city}
                onValueChange={(value) => update("city", value)}
                placeholder="e.g. Austin"
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Min Revenue ($)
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
                Max Revenue ($)
              </FieldLabel>
              <Input
                inputMode="numeric"
                value={filters.maxRevenue}
                onValueChange={(value) => update("maxRevenue", value)}
                placeholder="Any"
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
