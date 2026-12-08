"use client";

import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Textarea } from "@ui-sdk/react/textarea";
import {
  CRM_FORM_GRID_CLASS,
  CRM_FORM_INPUT_CLASS,
  CRM_FORM_LABEL_CLASS,
  CRM_FORM_LEGEND_CLASS,
  CRM_FORM_SECTION_CLASS,
  CRM_FORM_TEXTAREA_CLASS,
} from "@/components/crm/form-styles";
import type { LeadFormValues } from "../leads.types";

interface LeadAddressSectionProps {
  values: LeadFormValues;
  onChange: <K extends keyof LeadFormValues>(
    field: K,
    value: LeadFormValues[K],
  ) => void;
}

export function LeadAddressAndDescriptionSection({
  values,
  onChange,
}: LeadAddressSectionProps) {
  return (
    <>
      <FieldSet className={CRM_FORM_SECTION_CLASS}>
        <FieldLegend className={CRM_FORM_LEGEND_CLASS}>Address</FieldLegend>

        <div className={CRM_FORM_GRID_CLASS}>
          <Field name="country">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              Country / Region
            </FieldLabel>
            <Input
              value={values.country}
              onValueChange={(v) => onChange("country", v)}
              autoComplete="country-name"
              placeholder="United States"
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="building">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              Flat / House No. / Building / Apartment Name
            </FieldLabel>
            <Input
              value={values.building}
              onValueChange={(v) => onChange("building", v)}
              autoComplete="address-line2"
              placeholder="Suite 900, Pier 70"
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="street">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              Street Address
            </FieldLabel>
            <Input
              value={values.street}
              onValueChange={(v) => onChange("street", v)}
              autoComplete="address-line1"
              placeholder="420 22nd Street"
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="city">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>City</FieldLabel>
            <Input
              value={values.city}
              onValueChange={(v) => onChange("city", v)}
              autoComplete="address-level2"
              placeholder="San Francisco"
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="state">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              State / Province
            </FieldLabel>
            <Input
              value={values.state}
              onValueChange={(v) => onChange("state", v)}
              autoComplete="address-level1"
              placeholder="CA"
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="zipCode">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              Zip / Postal Code
            </FieldLabel>
            <Input
              type="text"
              value={values.zipCode}
              onValueChange={(v) => onChange("zipCode", v)}
              autoComplete="postal-code"
              placeholder="94107"
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="coordinates">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              Coordinates
            </FieldLabel>
            <Input
              value={values.coordinates}
              onValueChange={(v) => onChange("coordinates", v)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="37.7582, -122.3853"
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>
        </div>
      </FieldSet>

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
            onValueChange={(v) => onChange("description", v)}
            placeholder="Add lead notes, qualification details, or next steps…"
            className={CRM_FORM_TEXTAREA_CLASS}
          />
        </Field>
      </FieldSet>
    </>
  );
}
