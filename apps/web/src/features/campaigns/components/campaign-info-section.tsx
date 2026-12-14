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
  getCampaignStatusOptions,
  getCampaignTypeOptions,
} from "../campaigns.constants";
import type {
  CampaignFormValues,
  CampaignStatus,
  CampaignType,
} from "../campaigns.types";

interface CampaignInfoSectionProps {
  values: CampaignFormValues;
  members: TenantMember[];
  onChange: <K extends keyof CampaignFormValues>(
    field: K,
    value: CampaignFormValues[K],
  ) => void;
  nameRef?: RefObject<HTMLInputElement | null>;
}

export function CampaignInfoSection({
  values,
  members,
  onChange,
  nameRef,
}: CampaignInfoSectionProps) {
  const { tr, locale } = useI18n();

  const typeOptions = useMemo(() => getCampaignTypeOptions(locale), [locale]);
  const statusOptions = useMemo(
    () => getCampaignStatusOptions(locale),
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

  return (
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        {tr("Campaign Information", "Thông tin chiến dịch")}
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="name">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Campaign Name", "Tên chiến dịch")}{" "}
            <span className="text-red-600" aria-hidden="true">
              *
            </span>
          </FieldLabel>
          <Input
            ref={nameRef}
            required
            value={values.name}
            onValueChange={(value) => onChange("name", value)}
            placeholder={tr(
              "Q1 Manufacturing Summit",
              "Hội nghị Sản xuất Quý 1",
            )}
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {tr("Campaign Name is required.", "Tên chiến dịch là bắt buộc.")}
          </FieldError>
        </Field>

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Campaign Owner", "Người phụ trách")}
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
            items={typeOptions}
            value={values.type}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("type", next as CampaignType);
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
              {typeOptions.map((option) => (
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
            {tr("Status", "Trạng thái")}
          </FieldLabel>
          <Select
            items={statusOptions}
            value={values.status}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("status", next as CampaignStatus);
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

        <Field name="startDate">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Start Date", "Ngày bắt đầu")}
          </FieldLabel>
          <Input
            type="date"
            value={values.startDate}
            onValueChange={(value) => onChange("startDate", value)}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="endDate">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("End Date", "Ngày kết thúc")}
          </FieldLabel>
          <Input
            type="date"
            value={values.endDate}
            onValueChange={(value) => onChange("endDate", value)}
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <Field name="budget">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Budget", "Ngân sách")}
          </FieldLabel>
          <NumberInput
            value={values.budget}
            onValueChange={(next) => onChange("budget", next)}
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

        <Field name="expectedRevenue">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Expected Revenue", "Doanh thu dự kiến")}
          </FieldLabel>
          <NumberInput
            value={values.expectedRevenue}
            onValueChange={(next) => onChange("expectedRevenue", next)}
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
      </div>
    </FieldSet>
  );
}
