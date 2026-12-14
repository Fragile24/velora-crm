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
import { useMemo, type RefObject } from "react";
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
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TenantMember } from "@/lib/tenant-context";
import {
  getLocalizedContactStatusOptions,
  getLocalizedDepartmentOptions,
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
  const { tr, locale } = useI18n();

  const statusOptions = useMemo(
    () => getLocalizedContactStatusOptions(locale),
    [locale],
  );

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

  const accountSelectOptions = useMemo(
    () => [
      { value: "__none__", label: tr("— None —", "— Không chọn —") },
      ...accountOptions.map((account) => ({
        value: account.id,
        label: account.name,
      })),
    ],
    [accountOptions, tr],
  );

  const departmentOptions = useMemo(
    () => [
      { value: "__none__", label: tr("— None —", "— Không chọn —") },
      ...getLocalizedDepartmentOptions(locale),
    ],
    [locale, tr],
  );

  return (
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        {tr("Contact Information", "Thông tin liên hệ")}
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="firstName">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("First Name", "Tên")}{" "}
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
            placeholder={tr("Elena", "Minh")}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {tr("First Name is required.", "Vui lòng nhập tên.")}
          </FieldError>
        </Field>

        <Field name="lastName">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Last Name", "Họ")}{" "}
            <span className="text-red-600" aria-hidden="true">
              *
            </span>
          </FieldLabel>
          <Input
            required
            value={values.lastName}
            onValueChange={(value) => onChange("lastName", value)}
            autoComplete="family-name"
            placeholder={tr("Vance", "Nguyễn")}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {tr("Last Name is required.", "Vui lòng nhập họ.")}
          </FieldError>
        </Field>

        <AvatarUploadField
          value={values.avatarUrl}
          name={[values.firstName, values.lastName].filter(Boolean).join(" ")}
          onChange={(value) => onChange("avatarUrl", value)}
        />

        <Field name="email">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Email", "Email")}{" "}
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
            placeholder={tr("elena.vance@account.com", "minh.nguyen@congty.vn")}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {tr("Email is required.", "Vui lòng nhập email.")}
          </FieldError>
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            {tr(
              "Enter a valid email address.",
              "Vui lòng nhập địa chỉ email hợp lệ.",
            )}
          </FieldError>
        </Field>

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Contact Owner", "Người phụ trách")}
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

        <Field name="accountId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Account", "Công ty")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Contact Status", "Trạng thái liên hệ")}
          </FieldLabel>
          <Select
            items={statusOptions}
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
              {statusOptions.map((option) => (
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Title", "Chức danh")}
          </FieldLabel>
          <Input
            value={values.title}
            onValueChange={(value) => onChange("title", value)}
            autoComplete="organization-title"
            placeholder={tr("VP of Operations", "Giám đốc vận hành")}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="department">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Department", "Phòng ban")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Phone", "Điện thoại")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Mobile", "Di động")}
          </FieldLabel>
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
            {tr("Secondary Email", "Email phụ")}
          </FieldLabel>
          <Input
            type="email"
            value={values.secondaryEmail}
            onValueChange={(value) => onChange("secondaryEmail", value)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={tr("alternate@account.com", "email.phu@congty.vn")}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            {tr(
              "Enter a valid email address.",
              "Vui lòng nhập địa chỉ email hợp lệ.",
            )}
          </FieldError>
        </Field>

        <Field name="fax">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Fax", "Fax")}
          </FieldLabel>
          <Input
            type="tel"
            value={values.fax}
            onValueChange={(value) => onChange("fax", value)}
            placeholder="+1-415-555-0100"
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="website">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Website", "Trang web")}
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

        <Field name="skypeId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Skype ID", "Skype ID")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Twitter", "Twitter")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Email Opt Out", "Từ chối nhận email")}
          </FieldLabel>
        </Field>
      </div>
    </FieldSet>
  );
}
