"use client";

import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field";
import { Textarea } from "@ui-sdk/react/textarea";
import {
  CRM_FORM_LABEL_CLASS,
  CRM_FORM_LEGEND_CLASS,
  CRM_FORM_SECTION_CLASS,
  CRM_FORM_TEXTAREA_CLASS,
} from "@/components/crm/form-styles";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { DealFormValues } from "../deals.types";

interface DealDescriptionSectionProps {
  values: DealFormValues;
  onChange: <K extends keyof DealFormValues>(
    field: K,
    value: DealFormValues[K],
  ) => void;
}

export function DealDescriptionSection({
  values,
  onChange,
}: DealDescriptionSectionProps) {
  const { tr } = useI18n();

  return (
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        {tr("Description Information", "Thông tin mô tả")}
      </FieldLegend>

      <Field name="description">
        <FieldLabel className={CRM_FORM_LABEL_CLASS}>
          {tr("Description", "Mô tả")}
        </FieldLabel>
        <Textarea
          autoResize
          rows={4}
          value={values.description}
          onValueChange={(value) => onChange("description", value)}
          placeholder={tr(
            "Add deal notes, scope, buying committee, or next steps…",
            "Thêm ghi chú cơ hội, phạm vi, người ra quyết định hoặc bước tiếp theo…",
          )}
          className={CRM_FORM_TEXTAREA_CLASS}
        />
      </Field>
    </FieldSet>
  );
}
