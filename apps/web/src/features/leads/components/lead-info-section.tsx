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
import { AvatarUploadField } from "@/components/crm/avatar-upload-field";
import {
  CRM_FORM_CHECKBOX_CLASS,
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
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        Lead Information
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="firstName">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>First Name</FieldLabel>
          <Input
            ref={firstNameRef}
            value={values.firstName}
            onValueChange={(v) => onChange("firstName", v)}
            autoComplete="given-name"
            placeholder="Elena"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="lastName">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            Last Name <span className="text-red-600" aria-hidden="true">*</span>
          </FieldLabel>
          <Input
            required
            value={values.lastName}
            onValueChange={(v) => onChange("lastName", v)}
            autoComplete="family-name"
            placeholder="Vance"
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            Last Name is required.
          </FieldError>
        </Field>

        <Field name="company">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            Company <span className="text-red-600" aria-hidden="true">*</span>
          </FieldLabel>
          <Input
            required
            value={values.company}
            onValueChange={(v) => onChange("company", v)}
            autoComplete="organization"
            placeholder="Northstar Robotics"
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            Company is required.
          </FieldError>
        </Field>

        <AvatarUploadField
          value={values.avatarUrl}
          name={[values.firstName, values.lastName].filter(Boolean).join(" ")}
          onChange={(value) => onChange("avatarUrl", value)}
        />

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Lead Owner</FieldLabel>
          <Select
            items={ownerOptions}
            value={values.ownerId || "__none__"}
            onValueChange={(next) =>
              onChange("ownerId", next === "__none__" || !next ? "" : next)
            }
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon className="h-5 w-5 text-slate-500" aria-hidden="true" />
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
                    <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field name="title">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Title</FieldLabel>
          <Input
            value={values.title}
            onValueChange={(v) => onChange("title", v)}
            autoComplete="organization-title"
            placeholder="VP of Operations"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="leadStatus">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Lead Status</FieldLabel>
          <Select
            items={LEAD_STATUS_OPTIONS}
            value={values.leadStatus}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("leadStatus", next as LeadStatus);
              }
            }}
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon className="h-5 w-5 text-slate-500" aria-hidden="true" />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {LEAD_STATUS_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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

        <Field name="email">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Email</FieldLabel>
          <Input
            type="email"
            value={values.email}
            onValueChange={(v) => onChange("email", v)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="elena.vance@company.com"
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            Enter a valid email address.
          </FieldError>
        </Field>

        <Field name="phone">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Phone</FieldLabel>
          <Input
            type="tel"
            value={values.phone}
            onValueChange={(v) => onChange("phone", v)}
            autoComplete="tel"
            placeholder="+1-415-555-0141"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="mobile">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Mobile</FieldLabel>
          <Input
            type="tel"
            value={values.mobile}
            onValueChange={(v) => onChange("mobile", v)}
            autoComplete="tel"
            placeholder="+1-415-555-0191"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="secondaryEmail">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Secondary Email</FieldLabel>
          <Input
            type="email"
            value={values.secondaryEmail}
            onValueChange={(v) => onChange("secondaryEmail", v)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="alternate@company.com"
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            Enter a valid email address.
          </FieldError>
        </Field>

        <Field name="fax">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Fax</FieldLabel>
          <Input
            type="tel"
            value={values.fax}
            onValueChange={(v) => onChange("fax", v)}
            placeholder="+1-415-555-0100"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="website">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Website</FieldLabel>
          <Input
            type="url"
            value={values.website}
            onValueChange={(v) => onChange("website", v)}
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="https://company.com"
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            Enter a full URL starting with https:// or http://.
          </FieldError>
        </Field>

        <Field name="leadSource">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Lead Source</FieldLabel>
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
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon className="h-5 w-5 text-slate-500" aria-hidden="true" />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {sourceOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Industry</FieldLabel>
          <Select
            items={industryOptions}
            value={values.industry || "__none__"}
            onValueChange={(next) =>
              onChange("industry", next === "__none__" || !next ? "" : next)
            }
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon className="h-5 w-5 text-slate-500" aria-hidden="true" />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {industryOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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

        <Field name="rating">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Rating</FieldLabel>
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
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon className="h-5 w-5 text-slate-500" aria-hidden="true" />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {ratingOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Annual Revenue</FieldLabel>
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
                className={CRM_FORM_INPUT_CLASS}
              />
            </NumberInputGroup>
          </NumberInput>
        </Field>

        <Field name="noOfEmployees">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>No. of Employees</FieldLabel>
          <NumberInput
            value={values.noOfEmployees}
            onValueChange={(next) => onChange("noOfEmployees", next)}
            min={0}
            step={1}
          >
            <NumberInputGroup className="w-full">
              <NumberInputControl placeholder="0" className={CRM_FORM_INPUT_CLASS} />
            </NumberInputGroup>
          </NumberInput>
        </Field>

        <Field name="skypeId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Skype ID</FieldLabel>
          <Input
            value={values.skypeId}
            onValueChange={(v) => onChange("skypeId", v)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="skype.handle"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="twitter">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Twitter</FieldLabel>
          <Input
            value={values.twitter}
            onValueChange={(v) => onChange("twitter", v)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="@handle"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field
          name="emailOptOut"
          className="!flex-row items-center gap-3 self-end pb-2.5"
        >
          <Checkbox
            checked={values.emailOptOut}
            onCheckedChange={(next) => onChange("emailOptOut", next === true)}
            className={CRM_FORM_CHECKBOX_CLASS}
          >
            <CheckboxIndicator>
              <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </CheckboxIndicator>
          </Checkbox>
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Email Opt Out</FieldLabel>
        </Field>
      </div>
    </FieldSet>
  );
}
