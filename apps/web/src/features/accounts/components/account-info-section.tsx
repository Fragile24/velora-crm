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
import { AvatarUploadField } from "@/components/crm/avatar-upload-field";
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
  ACCOUNT_TYPE_OPTIONS,
  INDUSTRY_OPTIONS,
} from "../accounts.constants";
import type { AccountFormValues, AccountType } from "../accounts.types";

interface AccountInfoSectionProps {
  values: AccountFormValues;
  members: TenantMember[];
  onChange: <K extends keyof AccountFormValues>(
    field: K,
    value: AccountFormValues[K],
  ) => void;
  nameRef?: RefObject<HTMLInputElement | null>;
}

export function AccountInfoSection({
  values,
  members,
  onChange,
  nameRef,
}: AccountInfoSectionProps) {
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
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        Account Information
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="name">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            Account Name{" "}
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
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            Account Name is required.
          </FieldError>
        </Field>

        <AvatarUploadField
          value={values.avatarUrl}
          name={values.name}
          kind="organization"
          onChange={(value) => onChange("avatarUrl", value)}
        />

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Account Owner</FieldLabel>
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

        <Field name="type">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Type</FieldLabel>
          <Select
            items={ACCOUNT_TYPE_OPTIONS}
            value={values.type}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("type", next as AccountType);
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
              {ACCOUNT_TYPE_OPTIONS.map((option) => (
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
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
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

        <Field name="domain">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Domain</FieldLabel>
          <Input
            value={values.domain}
            onValueChange={(value) => onChange("domain", value)}
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="northstar.io"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="website">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Website</FieldLabel>
          <Input
            type="url"
            value={values.website}
            onValueChange={(value) => onChange("website", value)}
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="https://account.com"
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            Enter a full URL starting with https:// or http://.
          </FieldError>
        </Field>

        <Field name="email">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Email</FieldLabel>
          <Input
            type="email"
            value={values.email}
            onValueChange={(value) => onChange("email", value)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="hello@account.com"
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
            onValueChange={(value) => onChange("phone", value)}
            autoComplete="tel"
            placeholder="+1-415-555-0100"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="fax">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Fax</FieldLabel>
          <Input
            type="tel"
            value={values.fax}
            onValueChange={(value) => onChange("fax", value)}
            placeholder="+1-415-555-0101"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="annualRevenue">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            Annual Revenue
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            No. of Employees
          </FieldLabel>
          <NumberInput
            value={values.noOfEmployees}
            onValueChange={(next) => onChange("noOfEmployees", next)}
            min={0}
            step={1}
          >
            <NumberInputGroup className="w-full">
              <NumberInputControl
                placeholder="0"
                className={CRM_FORM_INPUT_CLASS}
              />
            </NumberInputGroup>
          </NumberInput>
        </Field>
      </div>
    </FieldSet>
  );
}
