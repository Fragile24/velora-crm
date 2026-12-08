"use client";

import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  NumberInput,
  NumberInputControl,
  NumberInputGroup,
} from "@ui-sdk/react/number-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import type { RefObject } from "react";
import type { TenantMember } from "@/lib/tenant-context";
import {
  CAMPAIGN_STATUS_OPTIONS,
  CAMPAIGN_TYPE_OPTIONS,
} from "../campaigns.constants";
import type {
  CampaignFormValues,
  CampaignStatus,
  CampaignType,
} from "../campaigns.types";

interface CampaignInfoSectionProps {
  values: CampaignFormValues;
  members: TenantMember[];
  onChange: <K extends keyof CampaignFormValues>(
    field: K,
    value: CampaignFormValues[K],
  ) => void;
  nameRef?: RefObject<HTMLInputElement | null>;
}

const INPUT_CLASS =
  "h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";

const SELECT_TRIGGER_CLASS =
  "flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";

const SELECT_CONTENT_CLASS =
  "max-h-64 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg";

const SELECT_ITEM_CLASS =
  "flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100";

const LABEL_CLASS = "text-xs font-medium text-slate-700";

export function CampaignInfoSection({
  values,
  members,
  onChange,
  nameRef,
}: CampaignInfoSectionProps) {
  const ownerOptions = [
    { value: "__none__", label: "Unassigned" },
    ...members.map((member) => ({
      value: member.userId,
      label: member.name,
    })),
  ];

  return (
    <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
      <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
        Campaign Information
      </FieldLegend>

      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        <div className="space-y-4">
          <Field name="ownerId">
            <FieldLabel className={LABEL_CLASS}>Campaign Owner</FieldLabel>
            <Select
              items={ownerOptions}
              value={values.ownerId || "__none__"}
              onValueChange={(next) =>
                onChange("ownerId", next === "__none__" || !next ? "" : next)
              }
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {ownerOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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

          <Field name="name">
            <FieldLabel className={LABEL_CLASS}>
              Campaign Name{" "}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </FieldLabel>
            <Input
              ref={nameRef}
              required
              value={values.name}
              onValueChange={(value) => onChange("name", value)}
              placeholder="Q1 Manufacturing Summit"
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              Campaign Name is required.
            </FieldError>
          </Field>

          <Field name="type">
            <FieldLabel className={LABEL_CLASS}>Type</FieldLabel>
            <Select
              items={CAMPAIGN_TYPE_OPTIONS}
              value={values.type}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("type", next as CampaignType);
                }
              }}
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {CAMPAIGN_TYPE_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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

          <Field name="status">
            <FieldLabel className={LABEL_CLASS}>Status</FieldLabel>
            <Select
              items={CAMPAIGN_STATUS_OPTIONS}
              value={values.status}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("status", next as CampaignStatus);
                }
              }}
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {CAMPAIGN_STATUS_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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
        </div>

        <div className="space-y-4">
          <Field name="startDate">
            <FieldLabel className={LABEL_CLASS}>Start Date</FieldLabel>
            <Input
              type="date"
              value={values.startDate}
              onValueChange={(value) => onChange("startDate", value)}
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="endDate">
            <FieldLabel className={LABEL_CLASS}>End Date</FieldLabel>
            <Input
              type="date"
              value={values.endDate}
              onValueChange={(value) => onChange("endDate", value)}
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="budget">
            <FieldLabel className={LABEL_CLASS}>Budget</FieldLabel>
            <NumberInput
              value={values.budget}
              onValueChange={(next) => onChange("budget", next)}
              min={0}
              step={0.01}
              format={{ style: "currency", currency: "USD" }}
            >
              <NumberInputGroup className="w-full">
                <NumberInputControl
                  placeholder="$0.00"
                  className={INPUT_CLASS}
                />
              </NumberInputGroup>
            </NumberInput>
          </Field>

          <Field name="expectedRevenue">
            <FieldLabel className={LABEL_CLASS}>Expected Revenue</FieldLabel>
            <NumberInput
              value={values.expectedRevenue}
              onValueChange={(next) => onChange("expectedRevenue", next)}
              min={0}
              step={0.01}
              format={{ style: "currency", currency: "USD" }}
            >
              <NumberInputGroup className="w-full">
                <NumberInputControl
                  placeholder="$0.00"
                  className={INPUT_CLASS}
                />
              </NumberInputGroup>
            </NumberInput>
          </Field>
        </div>
      </div>
    </FieldSet>
  );
}
