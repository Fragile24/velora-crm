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
  CURRENCY_OPTIONS,
  DEAL_STAGE_OPTIONS,
} from "../deals.constants";
import type {
  AccountOption,
  ContactOption,
  DealFormValues,
  DealStage,
} from "../deals.types";

interface DealInfoSectionProps {
  values: DealFormValues;
  members: TenantMember[];
  accountOptions: AccountOption[];
  contactOptions: ContactOption[];
  onChange: <K extends keyof DealFormValues>(
    field: K,
    value: DealFormValues[K],
  ) => void;
  titleRef?: RefObject<HTMLInputElement | null>;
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

export function DealInfoSection({
  values,
  members,
  accountOptions,
  contactOptions,
  onChange,
  titleRef,
}: DealInfoSectionProps) {
  const ownerOptions = [
    { value: "__none__", label: "Unassigned" },
    ...members.map((member) => ({
      value: member.userId,
      label: member.name,
    })),
  ];

  const accountSelectOptions = [
    { value: "__none__", label: "— None —" },
    ...accountOptions.map((account) => ({
      value: account.id,
      label: account.name,
    })),
  ];

  const contactSelectOptions = [
    { value: "__none__", label: "— None —" },
    ...contactOptions.map((contact) => ({
      value: contact.id,
      label: contact.fullName,
    })),
  ];

  const handleContactChange = (next: string) => {
    const contactId = next === "__none__" || !next ? "" : next;
    onChange("contactId", contactId);
    const contact = contactOptions.find((item) => item.id === contactId);
    if (contact?.accountId) {
      onChange("accountId", contact.accountId);
    }
  };

  return (
    <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
      <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
        Deal Information
      </FieldLegend>

      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        <div className="space-y-4">
          <Field name="ownerId">
            <FieldLabel className={LABEL_CLASS}>Deal Owner</FieldLabel>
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

          <Field name="title">
            <FieldLabel className={LABEL_CLASS}>
              Deal Title{" "}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </FieldLabel>
            <Input
              ref={titleRef}
              required
              value={values.title}
              onValueChange={(value) => onChange("title", value)}
              placeholder="Northstar multi-site rollout"
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              Deal Title is required.
            </FieldError>
          </Field>

          <Field name="accountId">
            <FieldLabel className={LABEL_CLASS}>Account</FieldLabel>
            <Select
              items={accountSelectOptions}
              value={values.accountId || "__none__"}
              onValueChange={(next) =>
                onChange("accountId", next === "__none__" || !next ? "" : next)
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
                {accountSelectOptions.map((option) => (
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

          <Field name="contactId">
            <FieldLabel className={LABEL_CLASS}>Contact</FieldLabel>
            <Select
              items={contactSelectOptions}
              value={values.contactId || "__none__"}
              onValueChange={(next) => handleContactChange(next as string)}
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {contactSelectOptions.map((option) => (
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
          <Field name="stage">
            <FieldLabel className={LABEL_CLASS}>Stage</FieldLabel>
            <Select
              items={DEAL_STAGE_OPTIONS}
              value={values.stage}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("stage", next as DealStage);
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
                {DEAL_STAGE_OPTIONS.map((option) => (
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

          <Field name="value">
            <FieldLabel className={LABEL_CLASS}>Deal Value</FieldLabel>
            <NumberInput
              value={values.value}
              onValueChange={(next) => onChange("value", next)}
              min={0}
              step={0.01}
              format={{ style: "currency", currency: values.currency }}
            >
              <NumberInputGroup className="w-full">
                <NumberInputControl
                  placeholder="$0.00"
                  className={INPUT_CLASS}
                />
              </NumberInputGroup>
            </NumberInput>
          </Field>

          <Field name="currency">
            <FieldLabel className={LABEL_CLASS}>Currency</FieldLabel>
            <Select
              items={CURRENCY_OPTIONS}
              value={values.currency}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("currency", next);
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
                {CURRENCY_OPTIONS.map((option) => (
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

          <Field name="expectedCloseAt">
            <FieldLabel className={LABEL_CLASS}>
              Expected Close Date
            </FieldLabel>
            <Input
              type="date"
              value={values.expectedCloseAt}
              onValueChange={(value) => onChange("expectedCloseAt", value)}
              className={INPUT_CLASS}
            />
          </Field>
        </div>
      </div>
    </FieldSet>
  );
}
