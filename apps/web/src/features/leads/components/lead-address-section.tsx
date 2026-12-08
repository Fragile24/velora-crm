"use client";

import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Textarea } from "@ui-sdk/react/textarea";
import type { LeadFormValues } from "../leads.types";

interface LeadAddressSectionProps {
  values: LeadFormValues;
  onChange: <K extends keyof LeadFormValues>(
    field: K,
    value: LeadFormValues[K],
  ) => void;
}

const INPUT_CLASS =
  "h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";

const LABEL_CLASS = "text-xs font-medium text-slate-700";

export function LeadAddressAndDescriptionSection({
  values,
  onChange,
}: LeadAddressSectionProps) {
  return (
    <>
      {/* Address section — matches Image 3 exact field order */}
      <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
        <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
          Address
        </FieldLegend>

        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          <Field name="country">
            <FieldLabel className={LABEL_CLASS}>Country / Region</FieldLabel>
            <Input
              value={values.country}
              onValueChange={(v) => onChange("country", v)}
              autoComplete="country-name"
              placeholder="United States"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="building">
            <FieldLabel className={LABEL_CLASS}>
              Flat / House No. / Building / Apartment Name
            </FieldLabel>
            <Input
              value={values.building}
              onValueChange={(v) => onChange("building", v)}
              autoComplete="address-line2"
              placeholder="Suite 900, Pier 70"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="street">
            <FieldLabel className={LABEL_CLASS}>Street Address</FieldLabel>
            <Input
              value={values.street}
              onValueChange={(v) => onChange("street", v)}
              autoComplete="address-line1"
              placeholder="420 22nd Street"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="city">
            <FieldLabel className={LABEL_CLASS}>City</FieldLabel>
            <Input
              value={values.city}
              onValueChange={(v) => onChange("city", v)}
              autoComplete="address-level2"
              placeholder="San Francisco"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="state">
            <FieldLabel className={LABEL_CLASS}>State / Province</FieldLabel>
            <Input
              value={values.state}
              onValueChange={(v) => onChange("state", v)}
              autoComplete="address-level1"
              placeholder="CA"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="zipCode">
            <FieldLabel className={LABEL_CLASS}>Zip / Postal Code</FieldLabel>
            <Input
              type="text"
              value={values.zipCode}
              onValueChange={(v) => onChange("zipCode", v)}
              autoComplete="postal-code"
              placeholder="94107"
              className={INPUT_CLASS}
            />
          </Field>

          <Field name="coordinates">
            <FieldLabel className={LABEL_CLASS}>Coordinates</FieldLabel>
            <Input
              value={values.coordinates}
              onValueChange={(v) => onChange("coordinates", v)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="37.7582, -122.3853"
              className={INPUT_CLASS}
            />
          </Field>
        </div>
      </FieldSet>

      {/* Description Information section — matches Image 4 */}
      <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
        <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
          Description Information
        </FieldLegend>

        <Field name="description">
          <FieldLabel className={LABEL_CLASS}>Description</FieldLabel>
          <Textarea
            autoResize
            rows={4}
            value={values.description}
            onValueChange={(v) => onChange("description", v)}
            placeholder="Add lead notes, qualification details, or next steps…"
            className="min-h-28 max-h-72 w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
          />
        </Field>
      </FieldSet>
    </>
  );
}
