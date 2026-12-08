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
  CONTACT_STATUS_OPTIONS,
  DEPARTMENT_OPTIONS,
} from "../contacts.constants";
import type {
  AccountOption,
  ContactFormValues,
  ContactStatus,
} from "../contacts.types";

interface ContactInfoSectionProps {
  values: ContactFormValues;
  members: TenantMember[];
  accountOptions: AccountOption[];
  onChange: <K extends keyof ContactFormValues>(
    field: K,
    value: ContactFormValues[K],
  ) => void;
  firstNameRef?: RefObject<HTMLInputElement | null>;
}

export function ContactInfoSection({
  values,
  members,
  accountOptions,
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

  const accountSelectOptions = [
    { value: "__none__", label: "— None —" },
    ...accountOptions.map((account) => ({
      value: account.id,
      label: account.name,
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
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        Contact Information
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="firstName">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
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
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            First Name is required.
          </FieldError>
        </Field>

        <Field name="lastName">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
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
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            Last Name is required.
          </FieldError>
        </Field>

        <AvatarUploadField
          value={values.avatarUrl}
          name={[values.firstName, values.lastName].filter(Boolean).join(" ")}
          onChange={(value) => onChange("avatarUrl", value)}
        />

        <Field name="email">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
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
            placeholder="elena.vance@account.com"
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            Email is required.
          </FieldError>
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            Enter a valid email address.
          </FieldError>
        </Field>

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Contact Owner</FieldLabel>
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

        <Field name="status">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Contact Status</FieldLabel>
          <Select
            items={CONTACT_STATUS_OPTIONS}
            value={values.status}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("status", next as ContactStatus);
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
              {CONTACT_STATUS_OPTIONS.map((option) => (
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

        <Field name="title">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Title</FieldLabel>
          <Input
            value={values.title}
            onValueChange={(value) => onChange("title", value)}
            autoComplete="organization-title"
            placeholder="VP of Operations"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="department">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Department</FieldLabel>
          <Select
            items={departmentOptions}
            value={values.department || "__none__"}
            onValueChange={(next) =>
              onChange("department", next === "__none__" || !next ? "" : next)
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
              {departmentOptions.map((option) => (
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

        <Field name="phone">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Phone</FieldLabel>
          <Input
            type="tel"
            value={values.phone}
            onValueChange={(value) => onChange("phone", value)}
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
            onValueChange={(value) => onChange("mobile", value)}
            autoComplete="tel"
            placeholder="+1-415-555-0191"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="secondaryEmail">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            Secondary Email
          </FieldLabel>
          <Input
            type="email"
            value={values.secondaryEmail}
            onValueChange={(value) => onChange("secondaryEmail", value)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="alternate@account.com"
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
            onValueChange={(value) => onChange("fax", value)}
            placeholder="+1-415-555-0100"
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

        <Field name="skypeId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Skype ID</FieldLabel>
          <Input
            value={values.skypeId}
            onValueChange={(value) => onChange("skypeId", value)}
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
            onValueChange={(value) => onChange("twitter", value)}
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
