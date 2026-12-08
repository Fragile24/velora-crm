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
import {
  CRM_FORM_ERROR_CLASS,
  CRM_FORM_GRID_CLASS,
  CRM_FORM_INPUT_CLASS,
  CRM_FORM_LABEL_CLASS,
  CRM_FORM_LEGEND_CLASS,
  CRM_FORM_SECTION_CLASS,
  CRM_FORM_SELECT_CONTENT_CLASS,
  CRM_FORM_SELECT_ITEM_CLASS,
  CRM_FORM_SELECT_TRIGGER_CLASS,
} from "@/components/crm/form-styles";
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
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        Deal Information
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="title">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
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
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            Deal Title is required.
          </FieldError>
        </Field>

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Deal Owner</FieldLabel>
          <Select
            items={ownerOptions}
            value={values.ownerId || "__none__"}
            onValueChange={(next) =>
              onChange("ownerId", next === "__none__" || !next ? "" : next)
            }
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {ownerOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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

        <Field name="stage">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Stage</FieldLabel>
          <Select
            items={DEAL_STAGE_OPTIONS}
            value={values.stage}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("stage", next as DealStage);
              }
            }}
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {DEAL_STAGE_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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

        <Field name="accountId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Account</FieldLabel>
          <Select
            items={accountSelectOptions}
            value={values.accountId || "__none__"}
            onValueChange={(next) =>
              onChange("accountId", next === "__none__" || !next ? "" : next)
            }
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {accountSelectOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Contact</FieldLabel>
          <Select
            items={contactSelectOptions}
            value={values.contactId || "__none__"}
            onValueChange={(next) => handleContactChange(next as string)}
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {contactSelectOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Deal Value</FieldLabel>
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
                className={CRM_FORM_INPUT_CLASS}
              />
            </NumberInputGroup>
          </NumberInput>
        </Field>

        <Field name="currency">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Currency</FieldLabel>
          <Select
            items={CURRENCY_OPTIONS}
            value={values.currency}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("currency", next);
              }
            }}
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {CURRENCY_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            Expected Close Date
          </FieldLabel>
          <Input
            type="date"
            value={values.expectedCloseAt}
            onValueChange={(value) => onChange("expectedCloseAt", value)}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>
      </div>
    </FieldSet>
  );
}
