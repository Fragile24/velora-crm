"use client";

import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field";
import { Textarea } from "@ui-sdk/react/textarea";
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
    <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
      <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
        Description Information
      </FieldLegend>

      <Field name="body">
        <FieldLabel className="text-xs font-medium text-slate-700">
          Description
        </FieldLabel>
        <Textarea
          autoResize
          rows={4}
          value={values.body}
          onValueChange={(value) => onChange("body", value)}
          placeholder="Add notes, agenda, call summary, or next steps…"
          className="min-h-28 max-h-72 w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
        />
      </Field>
    </FieldSet>
  );
}
