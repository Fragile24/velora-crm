"use client";

import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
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
  INDUSTRY_OPTIONS,
  LEAD_RATING_OPTIONS,
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_OPTIONS,
} from "../leads.constants";
import type {
  LeadFormValues,
  LeadRating,
  LeadSource,
  LeadStatus,
} from "../leads.types";

interface LeadInfoSectionProps {
  values: LeadFormValues;
  members: TenantMember[];
  onChange: <K extends keyof LeadFormValues>(
    field: K,
    value: LeadFormValues[K],
  ) => void;
  firstNameRef?: RefObject<HTMLInputElement | null>;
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

export function LeadInfoSection({
  values,
  members,
  onChange,
  firstNameRef,
}: LeadInfoSectionProps) {
  const ownerOptions = [
    { value: "__none__", label: "Unassigned" },
    ...members.map((m) => ({ value: m.userId, label: m.name })),
  ];

  const sourceOptions = [
    { value: "__none__", label: "— None —" },
    ...LEAD_SOURCE_OPTIONS,
  ];

  const ratingOptions = [
    { value: "__none__", label: "— None —" },
    ...LEAD_RATING_OPTIONS,
  ];

  const industryOptions = [
    { value: "__none__", label: "— None —" },
    ...INDUSTRY_OPTIONS.map((industry) => ({
      value: industry,
      label: industry,
    })),
  ];

  return (
    <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
      <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
        Lead Information
      </FieldLegend>

      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        {/* Left column — matches Image 1 field order */}
        <div className="space-y-4">
          <Field name="ownerId">
            <FieldLabel className={LABEL_CLASS}>Lead Owner</FieldLabel>
            <Select
              items={ownerOptions}
              value={values.ownerId || "__none__"}
              onValueChange={(next) =>
                onChange("ownerId", next === "__none__" || !next ? "" : next)
              }
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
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
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field name="firstName">
            <FieldLabel className={LABEL_CLASS}>First Name</FieldLabel>
            <Input
              ref={firstNameRef}
              value={values.firstName}
              onValueChange={(v) => onChange("firstName", v)}
              autoComplete="given-name"
              placeholder="Elena"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="title">
            <FieldLabel className={LABEL_CLASS}>Title</FieldLabel>
            <Input
              value={values.title}
              onValueChange={(v) => onChange("title", v)}
              autoComplete="organization-title"
              placeholder="VP of Operations"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="phone">
            <FieldLabel className={LABEL_CLASS}>Phone</FieldLabel>
            <Input
              type="tel"
              value={values.phone}
              onValueChange={(v) => onChange("phone", v)}
              autoComplete="tel"
              placeholder="+1-415-555-0141"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="mobile">
            <FieldLabel className={LABEL_CLASS}>Mobile</FieldLabel>
            <Input
              type="tel"
              value={values.mobile}
              onValueChange={(v) => onChange("mobile", v)}
              autoComplete="tel"
              placeholder="+1-415-555-0191"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="leadSource">
            <FieldLabel className={LABEL_CLASS}>Lead Source</FieldLabel>
            <Select
              items={sourceOptions}
              value={values.leadSource || "__none__"}
              onValueChange={(next) =>
                onChange(
                  "leadSource",
                  next === "__none__" || !next ? "" : (next as LeadSource),
                )
              }
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {sourceOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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

          <Field name="industry">
            <FieldLabel className={LABEL_CLASS}>Industry</FieldLabel>
            <Select
              items={industryOptions}
              value={values.industry || "__none__"}
              onValueChange={(next) =>
                onChange("industry", next === "__none__" || !next ? "" : next)
              }
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {industryOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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

          <Field name="annualRevenue">
            <FieldLabel className={LABEL_CLASS}>Annual Revenue</FieldLabel>
            <NumberInput
              value={values.annualRevenue}
              onValueChange={(next) => onChange("annualRevenue", next)}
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

          <Field name="emailOptOut" className="!flex-row items-center gap-2.5 pt-2">
            <Checkbox
              checked={values.emailOptOut}
              onCheckedChange={(next) => onChange("emailOptOut", next === true)}
              className="flex h-4 w-4 items-center justify-center rounded border border-slate-400 bg-white data-checked:border-blue-700 data-checked:bg-blue-700 data-checked:text-white"
            >
              <CheckboxIndicator>
                <CheckIcon className="h-3 w-3" aria-hidden="true" />
              </CheckboxIndicator>
            </Checkbox>
            <FieldLabel className={LABEL_CLASS}>Email Opt Out</FieldLabel>
          </Field>
        </div>

        {/* Right column — matches Image 2 field order */}
        <div className="space-y-4">
          <Field name="company">
            <FieldLabel className={LABEL_CLASS}>
              Company <span className="text-red-600" aria-hidden="true">*</span>
            </FieldLabel>
            <Input
              required
              value={values.company}
              onValueChange={(v) => onChange("company", v)}
              autoComplete="organization"
              placeholder="Northstar Robotics"
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              Company is required.
            </FieldError>
          </Field>

          <Field name="lastName">
            <FieldLabel className={LABEL_CLASS}>
              Last Name <span className="text-red-600" aria-hidden="true">*</span>
            </FieldLabel>
            <Input
              required
              value={values.lastName}
              onValueChange={(v) => onChange("lastName", v)}
              autoComplete="family-name"
              placeholder="Vance"
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              Last Name is required.
            </FieldError>
          </Field>

          <Field name="email">
            <FieldLabel className={LABEL_CLASS}>Email</FieldLabel>
            <Input
              type="email"
              value={values.email}
              onValueChange={(v) => onChange("email", v)}
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="elena.vance@company.com"
              className={INPUT_CLASS}
            />
            <FieldError match="typeMismatch" className="text-xs text-red-600">
              Enter a valid email address.
            </FieldError>
          </Field>

          <Field name="fax">
            <FieldLabel className={LABEL_CLASS}>Fax</FieldLabel>
            <Input
              type="tel"
              value={values.fax}
              onValueChange={(v) => onChange("fax", v)}
              placeholder="+1-415-555-0100"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="website">
            <FieldLabel className={LABEL_CLASS}>Website</FieldLabel>
            <Input
              type="url"
              value={values.website}
              onValueChange={(v) => onChange("website", v)}
              autoComplete="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="https://company.com"
              className={INPUT_CLASS}
            />
            <FieldError match="typeMismatch" className="text-xs text-red-600">
              Enter a full URL starting with https:// or http://.
            </FieldError>
          </Field>

          <Field name="leadStatus">
            <FieldLabel className={LABEL_CLASS}>Lead Status</FieldLabel>
            <Select
              items={LEAD_STATUS_OPTIONS}
              value={values.leadStatus}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("leadStatus", next as LeadStatus);
                }
              }}
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {LEAD_STATUS_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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

          <Field name="noOfEmployees">
            <FieldLabel className={LABEL_CLASS}>No. of Employees</FieldLabel>
            <NumberInput
              value={values.noOfEmployees}
              onValueChange={(next) => onChange("noOfEmployees", next)}
              min={0}
              step={1}
            >
              <NumberInputGroup className="w-full">
                <NumberInputControl placeholder="0" className={INPUT_CLASS} />
              </NumberInputGroup>
            </NumberInput>
          </Field>

          <Field name="rating">
            <FieldLabel className={LABEL_CLASS}>Rating</FieldLabel>
            <Select
              items={ratingOptions}
              value={values.rating || "__none__"}
              onValueChange={(next) =>
                onChange(
                  "rating",
                  next === "__none__" || !next ? "" : (next as LeadRating),
                )
              }
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {ratingOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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

          <Field name="skypeId">
            <FieldLabel className={LABEL_CLASS}>Skype ID</FieldLabel>
            <Input
              value={values.skypeId}
              onValueChange={(v) => onChange("skypeId", v)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="skype.handle"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="secondaryEmail">
            <FieldLabel className={LABEL_CLASS}>Secondary Email</FieldLabel>
            <Input
              type="email"
              value={values.secondaryEmail}
              onValueChange={(v) => onChange("secondaryEmail", v)}
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="alternate@company.com"
              className={INPUT_CLASS}
            />
            <FieldError match="typeMismatch" className="text-xs text-red-600">
              Enter a valid email address.
            </FieldError>
          </Field>

          <Field name="twitter">
            <FieldLabel className={LABEL_CLASS}>Twitter</FieldLabel>
            <Input
              value={values.twitter}
              onValueChange={(v) => onChange("twitter", v)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="@handle"
              className={INPUT_CLASS}
            />
          </Field>
        </div>
      </div>
    </FieldSet>
  );
}
