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
  return (
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        Description Information
      </FieldLegend>

      <Field name="description">
        <FieldLabel className={CRM_FORM_LABEL_CLASS}>Description</FieldLabel>
        <Textarea
          autoResize
          rows={4}
          value={values.description}
          onValueChange={(value) => onChange("description", value)}
          placeholder="Add deal notes, scope, buying committee, or next steps…"
          className={CRM_FORM_TEXTAREA_CLASS}
        />
      </Field>
    </FieldSet>
  );
}
