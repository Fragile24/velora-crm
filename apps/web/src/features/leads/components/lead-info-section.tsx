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
  getLocalizedIndustryOptions,
  getLocalizedLeadRatingOptions,
  getLocalizedLeadSourceOptions,
  getLocalizedLeadStatusOptions,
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
  const { tr, locale } = useI18n();

  const statusOptions = useMemo(
    () => getLocalizedLeadStatusOptions(locale),
    [locale],
  );

  const ownerOptions = useMemo(
    () => [
      { value: "__none__", label: tr("Unassigned", "Chưa phân công") },
      ...members.map((m) => ({ value: m.userId, label: m.name })),
    ],
    [members, tr],
  );

  const sourceOptions = useMemo(
    () => [
      { value: "__none__", label: tr("— None —", "— Không có —") },
      ...getLocalizedLeadSourceOptions(locale),
    ],
    [locale, tr],
  );

  const ratingOptions = useMemo(
    () => [
      { value: "__none__", label: tr("— None —", "— Không có —") },
      ...getLocalizedLeadRatingOptions(locale),
    ],
    [locale, tr],
  );

  const industryOptions = useMemo(
    () => [
      { value: "__none__", label: tr("— None —", "— Không có —") },
      ...getLocalizedIndustryOptions(locale),
    ],
    [locale, tr],
  );

  return (
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        {tr("Lead Information", "Thông tin khách hàng tiềm năng")}
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="firstName">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("First Name", "Tên")}
          </FieldLabel>
          <Input
            ref={firstNameRef}
            value={values.firstName}
            onValueChange={(v) => onChange("firstName", v)}
            autoComplete="given-name"
            placeholder={tr("Elena", "Minh")}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="lastName">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Last Name", "Họ")}{" "}
            <span className="text-red-600" aria-hidden="true">*</span>
          </FieldLabel>
          <Input
            required
            value={values.lastName}
            onValueChange={(v) => onChange("lastName", v)}
            autoComplete="family-name"
            placeholder={tr("Vance", "Nguyễn")}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {tr("Last Name is required.", "Vui lòng nhập họ.")}
          </FieldError>
        </Field>

        <Field name="company">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Company", "Công ty")}{" "}
            <span className="text-red-600" aria-hidden="true">*</span>
          </FieldLabel>
          <Input
            required
            value={values.company}
            onValueChange={(v) => onChange("company", v)}
            autoComplete="organization"
            placeholder={tr("Northstar Robotics", "Công ty TNHH ABC")}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {tr("Company is required.", "Vui lòng nhập công ty.")}
          </FieldError>
        </Field>

        <AvatarUploadField
          value={values.avatarUrl}
          name={[values.firstName, values.lastName].filter(Boolean).join(" ")}
          onChange={(value) => onChange("avatarUrl", value)}
        />

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Lead Owner", "Người phụ trách")}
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Title", "Chức danh")}
          </FieldLabel>
          <Input
            value={values.title}
            onValueChange={(v) => onChange("title", v)}
            autoComplete="organization-title"
            placeholder={tr("VP of Operations", "Giám đốc vận hành")}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="leadStatus">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Lead Status", "Trạng thái")}
          </FieldLabel>
          <Select
            items={statusOptions}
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
              {statusOptions.map((option) => (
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Email", "Email")}
          </FieldLabel>
          <Input
            type="email"
            value={values.email}
            onValueChange={(v) => onChange("email", v)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={tr("elena.vance@company.com", "minh.nguyen@company.com")}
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
            onValueChange={(v) => onChange("phone", v)}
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
            onValueChange={(v) => onChange("mobile", v)}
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
            onValueChange={(v) => onChange("secondaryEmail", v)}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="alternate@company.com"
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
            onValueChange={(v) => onChange("fax", v)}
            placeholder="+1-415-555-0100"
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
            onValueChange={(v) => onChange("website", v)}
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="https://company.com"
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="typeMismatch" className={CRM_FORM_ERROR_CLASS}>
            {tr(
              "Enter a full URL starting with https:// or http://.",
              "Vui lòng nhập URL đầy đủ bắt đầu bằng https:// hoặc http://.",
            )}
          </FieldError>
        </Field>

        <Field name="leadSource">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Lead Source", "Nguồn khách hàng")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Rating", "Đánh giá")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Annual Revenue", "Doanh thu hằng năm")}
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
              <NumberInputControl placeholder="0" className={CRM_FORM_INPUT_CLASS} />
            </NumberInputGroup>
          </NumberInput>
        </Field>

        <Field name="skypeId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Skype ID", "Skype ID")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Twitter", "Twitter")}
          </FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Email Opt Out", "Từ chối nhận email")}
          </FieldLabel>
        </Field>
      </div>
    </FieldSet>
  );
}
