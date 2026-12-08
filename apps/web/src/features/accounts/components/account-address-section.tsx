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
import type { AccountFormValues } from "../accounts.types";

interface AccountAddressSectionProps {
  values: AccountFormValues;
  onChange: <K extends keyof AccountFormValues>(
    field: K,
    value: AccountFormValues[K],
  ) => void;
}

export function AccountAddressAndDescriptionSection({
  values,
  onChange,
}: AccountAddressSectionProps) {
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
              onValueChange={(value) => onChange("country", value)}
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
              onValueChange={(value) => onChange("building", value)}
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
              onValueChange={(value) => onChange("street", value)}
              autoComplete="address-line1"
              placeholder="420 22nd Street"
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="city">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>City</FieldLabel>
            <Input
              value={values.city}
              onValueChange={(value) => onChange("city", value)}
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
              onValueChange={(value) => onChange("state", value)}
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
              onValueChange={(value) => onChange("zipCode", value)}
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
              onValueChange={(value) => onChange("coordinates", value)}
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
            onValueChange={(value) => onChange("description", value)}
            placeholder="Add account notes, buying committee, or relationship history…"
            className={CRM_FORM_TEXTAREA_CLASS}
          />
        </Field>
      </FieldSet>
    </>
  );
}
