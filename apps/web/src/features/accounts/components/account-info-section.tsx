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
import { useMemo, type RefObject } from "react";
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
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TenantMember } from "@/lib/tenant-context";
import {
  getAccountTypeOptions,
  getIndustryOptions,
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
  const { tr, locale } = useI18n();

  const ownerOptions = useMemo(
    () => [
      { value: "__none__", label: tr("Unassigned", "Chưa phân công") },
      ...members.map((member) => ({
        value: member.userId,
        label: member.name,
      })),
    ],
    [members, tr],
  );

  const accountTypeOptions = useMemo(
    () => getAccountTypeOptions(locale),
    [locale],
  );

  const industryOptions = useMemo(
    () => [
      { value: "__none__", label: tr("— None —", "— Không chọn —") },
      ...getIndustryOptions(locale),
    ],
    [locale, tr],
  );

  return (
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        {tr("Account Information", "Thông tin công ty")}
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="name">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Account Name", "Tên công ty")}{" "}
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
            placeholder={tr(
              "Northstar Robotics",
              "VD: Công ty TNHH Minh Khang",
            )}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {tr("Account Name is required.", "Vui lòng nhập tên công ty.")}
          </FieldError>
        </Field>

        <AvatarUploadField
          value={values.avatarUrl}
          name={values.name}
          kind="organization"
          onChange={(value) => onChange("avatarUrl", value)}
        />

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Account Owner", "Người phụ trách")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Type", "Loại")}
          </FieldLabel>
          <Select
            items={accountTypeOptions}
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
              {accountTypeOptions.map((option) => (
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Industry", "Ngành nghề")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Domain", "Tên miền")}
          </FieldLabel>
          <Input
            value={values.domain}
            onValueChange={(value) => onChange("domain", value)}
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={tr("northstar.io", "congty.vn")}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="website">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Website", "Website")}
          </FieldLabel>
          <Input
            type="url"
            value={values.website}
            onValueChange={(value) => onChange("website", value)}
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={tr("https://account.com", "https://congty.vn")}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            {tr(
              "Enter a full URL starting with https:// or http://.",
              "Vui lòng nhập URL đầy đủ bắt đầu bằng https:// hoặc http://.",
            )}
          </FieldError>
        </Field>

        <Field name="email">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Email", "Email")}
          </FieldLabel>
          <Input
            type="email"
            value={values.email}
            onValueChange={(value) => onChange("email", value)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={tr("hello@account.com", "lienhe@congty.vn")}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            {tr(
              "Enter a valid email address.",
              "Vui lòng nhập địa chỉ email hợp lệ.",
            )}
          </FieldError>
        </Field>

        <Field name="phone">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Phone", "Điện thoại")}
          </FieldLabel>
          <Input
            type="tel"
            value={values.phone}
            onValueChange={(value) => onChange("phone", value)}
            autoComplete="tel"
            placeholder={tr("+1-415-555-0100", "+84-28-5555-0100")}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="fax">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Fax", "Fax")}
          </FieldLabel>
          <Input
            type="tel"
            value={values.fax}
            onValueChange={(value) => onChange("fax", value)}
            placeholder={tr("+1-415-555-0101", "+84-28-5555-0101")}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="annualRevenue">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Annual Revenue", "Doanh thu năm")}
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
            {tr("No. of Employees", "Số nhân viên")}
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
