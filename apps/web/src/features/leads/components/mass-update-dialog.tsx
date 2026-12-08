"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { useState } from "react";
import type { TenantMember } from "@/lib/tenant-context";
import { massUpdateLeads } from "../leads.api";
import {
  INDUSTRY_OPTIONS,
  LEAD_RATING_OPTIONS,
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_OPTIONS,
} from "../leads.constants";
import type { BulkLeadTarget, MassUpdateField } from "../leads.types";

const FIELD_OPTIONS: { value: MassUpdateField; label: string }[] = [
  { value: "leadStatus", label: "Lead Status" },
  { value: "leadSource", label: "Lead Source" },
  { value: "rating", label: "Rating" },
  { value: "ownerId", label: "Lead Owner" },
  { value: "industry", label: "Industry" },
  { value: "emailOptOut", label: "Email Opt Out" },
  { value: "country", label: "Country / Region" },
  { value: "city", label: "City" },
  { value: "state", label: "State / Province" },
];

const BOOL_OPTIONS = [
  { value: "true", label: "Yes (Opt Out of Emails)" },
  { value: "false", label: "No (Subscribed)" },
];

interface MassUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BulkLeadTarget;
  targetCount: number;
  tenantSlug: string;
  members: TenantMember[];
  onSuccess: () => void;
}

export function MassUpdateDialog({
  open,
  onOpenChange,
  target,
  targetCount,
  tenantSlug,
  members,
  onSuccess,
}: MassUpdateDialogProps) {
  const [field, setField] = useState<MassUpdateField>("leadStatus");
  const [value, setValue] = useState<string>("CONTACTED");
  const [error, setError] = useState<string | null>(null);

  const handleFieldChange = (nextField: MassUpdateField) => {
    setField(nextField);
    setError(null);
    if (nextField === "leadStatus") setValue("CONTACTED");
    else if (nextField === "leadSource") setValue("WEBSITE");
    else if (nextField === "rating") setValue("WARM");
    else if (nextField === "emailOptOut") setValue("true");
    else if (nextField === "ownerId") setValue(members[0]?.userId ?? "__clear__");
    else if (nextField === "industry") setValue(INDUSTRY_OPTIONS[0]);
    else setValue("");
  };

  const getSelectOptions = () => {
    if (field === "leadStatus") return LEAD_STATUS_OPTIONS;
    if (field === "leadSource") {
      return [{ value: "__clear__", label: "Clear value" }, ...LEAD_SOURCE_OPTIONS];
    }
    if (field === "rating") {
      return [{ value: "__clear__", label: "Clear value" }, ...LEAD_RATING_OPTIONS];
    }
    if (field === "emailOptOut") return BOOL_OPTIONS;
    if (field === "ownerId") {
      return [
        { value: "__clear__", label: "Unassigned" },
        ...members.map((m) => ({ value: m.userId, label: m.name })),
      ];
    }
    if (field === "industry") {
      return [
        { value: "__clear__", label: "Clear value" },
        ...INDUSTRY_OPTIONS.map((item) => ({ value: item, label: item })),
      ];
    }
    return null;
  };

  const selectOptions = getSelectOptions();

  const handleSubmit = async () => {
    setError(null);
    let parsedValue: string | boolean | null = value;
    if (field === "emailOptOut") {
      parsedValue = value === "true";
    } else if (value === "__clear__" || value.trim() === "") {
      parsedValue = null;
    }

    try {
      const result = await massUpdateLeads(
        { ...target, field, value: parsedValue },
        tenantSlug,
      );
      toast.success(`Updated ${result.updatedCount} lead(s)`);
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Mass update failed");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold text-slate-900">
              Mass Update Leads
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              Apply a single field update to{" "}
              <strong className="font-semibold text-slate-900">
                {targetCount} selected lead(s)
              </strong>
              .
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close mass update dialog"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="mt-5 space-y-4">
          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              Field to Update
            </FieldLabel>
            <Select
              items={FIELD_OPTIONS}
              value={field}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  handleFieldChange(next as MassUpdateField);
                }
              }}
            >
              <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-64 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {FIELD_OPTIONS.map((option) => (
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
              New Value
            </FieldLabel>
            {selectOptions ? (
              <Select
                items={selectOptions}
                value={value}
                onValueChange={(next) => {
                  if (typeof next === "string") setValue(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="max-h-60 min-w-64 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {selectOptions.map((option) => (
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
            ) : (
              <Input
                value={value}
                onValueChange={setValue}
                placeholder="Enter new value (leave blank to clear)"
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            )}
          </Field>

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </DialogClose>
            <Button
              onClick={handleSubmit}
              pendingAnnouncement="Updating selected leads"
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 data-pending:opacity-60"
            >
              Update {targetCount} Lead{targetCount === 1 ? "" : "s"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
