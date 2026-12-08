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
  CONTACT_STATUS_OPTIONS,
  DEPARTMENT_OPTIONS,
} from "../contacts.constants";
import type {
  CompanyOption,
  ContactFormValues,
  ContactStatus,
} from "../contacts.types";

interface ContactInfoSectionProps {
  values: ContactFormValues;
  members: TenantMember[];
  companyOptions: CompanyOption[];
  onChange: <K extends keyof ContactFormValues>(
    field: K,
    value: ContactFormValues[K],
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

export function ContactInfoSection({
  values,
  members,
  companyOptions,
  onChange,
  firstNameRef,
}: ContactInfoSectionProps) {
  const ownerOptions = [
    { value: "__none__", label: "Unassigned" },
    ...members.map((member) => ({
      value: member.userId,
      label: member.name,
    })),
  ];

  const companySelectOptions = [
    { value: "__none__", label: "— None —" },
    ...companyOptions.map((company) => ({
      value: company.id,
      label: company.name,
    })),
  ];

  const departmentOptions = [
    { value: "__none__", label: "— None —" },
    ...DEPARTMENT_OPTIONS.map((department) => ({
      value: department,
      label: department,
    })),
  ];

  return (
    <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
      <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
        Contact Information
      </FieldLegend>

      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        <div className="space-y-4">
          <Field name="ownerId">
            <FieldLabel className={LABEL_CLASS}>Contact Owner</FieldLabel>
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

          <Field name="firstName">
            <FieldLabel className={LABEL_CLASS}>
              First Name{" "}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </FieldLabel>
            <Input
              ref={firstNameRef}
              required
              value={values.firstName}
              onValueChange={(value) => onChange("firstName", value)}
              autoComplete="given-name"
              placeholder="Elena"
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              First Name is required.
            </FieldError>
          </Field>

          <Field name="title">
            <FieldLabel className={LABEL_CLASS}>Title</FieldLabel>
            <Input
              value={values.title}
              onValueChange={(value) => onChange("title", value)}
              autoComplete="organization-title"
              placeholder="VP of Operations"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="department">
            <FieldLabel className={LABEL_CLASS}>Department</FieldLabel>
            <Select
              items={departmentOptions}
              value={values.department || "__none__"}
              onValueChange={(next) =>
                onChange(
                  "department",
                  next === "__none__" || !next ? "" : next,
                )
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
                {departmentOptions.map((option) => (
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

          <Field name="phone">
            <FieldLabel className={LABEL_CLASS}>Phone</FieldLabel>
            <Input
              type="tel"
              value={values.phone}
              onValueChange={(value) => onChange("phone", value)}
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
              onValueChange={(value) => onChange("mobile", value)}
              autoComplete="tel"
              placeholder="+1-415-555-0191"
              className={INPUT_CLASS}
            />
          </Field>

          <Field
            name="emailOptOut"
            className="!flex-row items-center gap-2.5 pt-2"
          >
            <Checkbox
              checked={values.emailOptOut}
              onCheckedChange={(next) =>
                onChange("emailOptOut", next === true)
              }
              className="flex h-4 w-4 items-center justify-center rounded border border-slate-400 bg-white data-checked:border-blue-700 data-checked:bg-blue-700 data-checked:text-white"
            >
              <CheckboxIndicator>
                <CheckIcon className="h-3 w-3" aria-hidden="true" />
              </CheckboxIndicator>
            </Checkbox>
            <FieldLabel className={LABEL_CLASS}>Email Opt Out</FieldLabel>
          </Field>
        </div>

        <div className="space-y-4">
          <Field name="companyId">
            <FieldLabel className={LABEL_CLASS}>Company</FieldLabel>
            <Select
              items={companySelectOptions}
              value={values.companyId || "__none__"}
              onValueChange={(next) =>
                onChange("companyId", next === "__none__" || !next ? "" : next)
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
                {companySelectOptions.map((option) => (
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

          <Field name="lastName">
            <FieldLabel className={LABEL_CLASS}>
              Last Name{" "}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </FieldLabel>
            <Input
              required
              value={values.lastName}
              onValueChange={(value) => onChange("lastName", value)}
              autoComplete="family-name"
              placeholder="Vance"
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              Last Name is required.
            </FieldError>
          </Field>

          <Field name="email">
            <FieldLabel className={LABEL_CLASS}>
              Email{" "}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </FieldLabel>
            <Input
              type="email"
              required
              value={values.email}
              onValueChange={(value) => onChange("email", value)}
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="elena.vance@company.com"
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              Email is required.
            </FieldError>
            <FieldError match="typeMismatch" className="text-xs text-red-600">
              Enter a valid email address.
            </FieldError>
          </Field>

          <Field name="secondaryEmail">
            <FieldLabel className={LABEL_CLASS}>Secondary Email</FieldLabel>
            <Input
              type="email"
              value={values.secondaryEmail}
              onValueChange={(value) => onChange("secondaryEmail", value)}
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

          <Field name="fax">
            <FieldLabel className={LABEL_CLASS}>Fax</FieldLabel>
            <Input
              type="tel"
              value={values.fax}
              onValueChange={(value) => onChange("fax", value)}
              placeholder="+1-415-555-0100"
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

          <Field name="status">
            <FieldLabel className={LABEL_CLASS}>Contact Status</FieldLabel>
            <Select
              items={CONTACT_STATUS_OPTIONS}
              value={values.status}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("status", next as ContactStatus);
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
                {CONTACT_STATUS_OPTIONS.map((option) => (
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

          <Field name="skypeId">
            <FieldLabel className={LABEL_CLASS}>Skype ID</FieldLabel>
            <Input
              value={values.skypeId}
              onValueChange={(value) => onChange("skypeId", value)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="skype.handle"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="twitter">
            <FieldLabel className={LABEL_CLASS}>Twitter</FieldLabel>
            <Input
              value={values.twitter}
              onValueChange={(value) => onChange("twitter", value)}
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
