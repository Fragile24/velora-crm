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
import type { TenantMember } from "@/lib/tenant-context";
import {
  ACTIVITY_MODULE_CONFIG,
  ACTIVITY_PRIORITY_OPTIONS,
  ACTIVITY_STATUS_OPTIONS,
} from "../activities.constants";
import type {
  AccountOption,
  ActivityFilters,
  ActivityModuleType,
  ActivityPriority,
  ActivityStatus,
} from "../activities.types";

interface ActivitiesFilterPanelProps {
  moduleType: ActivityModuleType;
  filters: ActivityFilters;
  members: TenantMember[];
  accountOptions: AccountOption[];
  onChange: (next: ActivityFilters) => void;
  onReset: () => void;
}

export function ActivitiesFilterPanel({
  moduleType,
  filters,
  members,
  accountOptions,
  onChange,
  onReset,
}: ActivitiesFilterPanelProps) {
  const config = ACTIVITY_MODULE_CONFIG[moduleType];

  const ownerOptions = [
    { value: "__any__", label: "All Owners" },
    ...members.map((member) => ({
      value: member.userId,
      label: member.name,
    })),
  ];

  const accountSelectOptions = [
    { value: "__any__", label: "All Accounts" },
    ...accountOptions.map((account) => ({
      value: account.id,
      label: account.name,
    })),
  ];

  const update = <K extends keyof ActivityFilters>(
    key: K,
    value: ActivityFilters[K],
  ) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <aside className="crm-surface-enter w-full shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:w-64">
      <search>
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Filter {config.plural}
          </h2>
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
              <SearchIcon
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={filters.search}
                onValueChange={(value) => update("search", value)}
                placeholder={`${config.subjectLabel}, account, contact…`}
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
              Status
            </FieldLabel>
            <Select
              multiple
              items={ACTIVITY_STATUS_OPTIONS}
              value={filters.status}
              onValueChange={(next) =>
                update("status", next as ActivityStatus[])
              }
              placeholder="Any status"
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue maxLabels={1} getMoreLabel={(c) => `+${c} more`} />
                <ChevronDownIcon
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {ACTIVITY_STATUS_OPTIONS.map((option) => (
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
              Priority
            </FieldLabel>
            <Select
              multiple
              items={ACTIVITY_PRIORITY_OPTIONS}
              value={filters.priority}
              onValueChange={(next) =>
                update("priority", next as ActivityPriority[])
              }
              placeholder="Any priority"
            >
              <SelectTrigger className="flex h-8 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-800">
                <SelectValue maxLabels={2} getMoreLabel={(c) => `+${c}`} />
                <ChevronDownIcon
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className="min-w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {ACTIVITY_PRIORITY_OPTIONS.map((option) => (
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
              Assigned To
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
              Account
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
                {config.dateFilterLabel} From
              </FieldLabel>
              <Input
                type="date"
                value={filters.dateFrom}
                onValueChange={(value) => update("dateFrom", value)}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {config.dateFilterLabel} To
              </FieldLabel>
              <Input
                type="date"
                value={filters.dateTo}
                onValueChange={(value) => update("dateTo", value)}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </Field>
          </div>
        </div>
      </search>
    </aside>
  );
}
