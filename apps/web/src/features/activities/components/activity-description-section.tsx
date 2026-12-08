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
import type { ActivityFormValues } from "../activities.types";

interface ActivityDescriptionSectionProps {
  values: ActivityFormValues;
  onChange: <K extends keyof ActivityFormValues>(
    field: K,
    value: ActivityFormValues[K],
  ) => void;
}

export function ActivityDescriptionSection({
  values,
  onChange,
}: ActivityDescriptionSectionProps) {
  return (
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        Description Information
      </FieldLegend>

      <Field name="body">
        <FieldLabel className={CRM_FORM_LABEL_CLASS}>Description</FieldLabel>
        <Textarea
          autoResize
          rows={4}
          value={values.body}
          onValueChange={(value) => onChange("body", value)}
          placeholder="Add notes, agenda, call summary, or next steps…"
          className={CRM_FORM_TEXTAREA_CLASS}
        />
      </Field>
    </FieldSet>
  );
}
