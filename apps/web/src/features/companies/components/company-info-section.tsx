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
  COMPANY_TYPE_OPTIONS,
  INDUSTRY_OPTIONS,
} from "../companies.constants";
import type { CompanyFormValues, CompanyType } from "../companies.types";

interface CompanyInfoSectionProps {
  values: CompanyFormValues;
  members: TenantMember[];
  onChange: <K extends keyof CompanyFormValues>(
    field: K,
    value: CompanyFormValues[K],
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

export function CompanyInfoSection({
  values,
  members,
  onChange,
  nameRef,
}: CompanyInfoSectionProps) {
  const ownerOptions = [
    { value: "__none__", label: "Unassigned" },
    ...members.map((member) => ({
      value: member.userId,
      label: member.name,
    })),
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
        Company Information
      </FieldLegend>

      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        <div className="space-y-4">
          <Field name="ownerId">
            <FieldLabel className={LABEL_CLASS}>Company Owner</FieldLabel>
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
              Company Name{" "}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </FieldLabel>
            <Input
              ref={nameRef}
              required
              value={values.name}
              onValueChange={(value) => onChange("name", value)}
              autoComplete="organization"
              placeholder="Northstar Robotics"
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              Company Name is required.
            </FieldError>
          </Field>

          <Field name="domain">
            <FieldLabel className={LABEL_CLASS}>Domain</FieldLabel>
            <Input
              value={values.domain}
              onValueChange={(value) => onChange("domain", value)}
              autoComplete="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="northstar.io"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="type">
            <FieldLabel className={LABEL_CLASS}>Type</FieldLabel>
            <Select
              items={COMPANY_TYPE_OPTIONS}
              value={values.type}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("type", next as CompanyType);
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
                {COMPANY_TYPE_OPTIONS.map((option) => (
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
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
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
        </div>

        <div className="space-y-4">
          <Field name="email">
            <FieldLabel className={LABEL_CLASS}>Email</FieldLabel>
            <Input
              type="email"
              value={values.email}
              onValueChange={(value) => onChange("email", value)}
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="hello@company.com"
              className={INPUT_CLASS}
            />
            <FieldError match="typeMismatch" className="text-xs text-red-600">
              Enter a valid email address.
            </FieldError>
          </Field>

          <Field name="phone">
            <FieldLabel className={LABEL_CLASS}>Phone</FieldLabel>
            <Input
              type="tel"
              value={values.phone}
              onValueChange={(value) => onChange("phone", value)}
              autoComplete="tel"
              placeholder="+1-415-555-0100"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="fax">
            <FieldLabel className={LABEL_CLASS}>Fax</FieldLabel>
            <Input
              type="tel"
              value={values.fax}
              onValueChange={(value) => onChange("fax", value)}
              placeholder="+1-415-555-0101"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="website">
            <FieldLabel className={LABEL_CLASS}>Website</FieldLabel>
            <Input
              type="url"
              value={values.website}
              onValueChange={(value) => onChange("website", value)}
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
        </div>
      </div>
    </FieldSet>
  );
}
