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
import { useI18n } from "@/lib/i18n/i18n-context";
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
  const { tr } = useI18n();

  return (
    <>
      <FieldSet className={CRM_FORM_SECTION_CLASS}>
        <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
          {tr("Address", "Địa chỉ")}
        </FieldLegend>

        <div className={CRM_FORM_GRID_CLASS}>
          <Field name="country">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr("Country / Region", "Quốc gia / Khu vực")}
            </FieldLabel>
            <Input
              value={values.country}
              onValueChange={(v) => onChange("country", v)}
              autoComplete="country-name"
              placeholder={tr("United States", "Việt Nam")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="building">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr(
                "Flat / House No. / Building / Apartment Name",
                "Căn hộ / Số nhà / Tòa nhà",
              )}
            </FieldLabel>
            <Input
              value={values.building}
              onValueChange={(v) => onChange("building", v)}
              autoComplete="address-line2"
              placeholder={tr("Suite 900, Pier 70", "Tầng 12, Tòa nhà Bitexco")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="street">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr("Street Address", "Địa chỉ đường phố")}
            </FieldLabel>
            <Input
              value={values.street}
              onValueChange={(v) => onChange("street", v)}
              autoComplete="address-line1"
              placeholder={tr("420 22nd Street", "2 Hải Triều")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="city">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr("City", "Thành phố")}
            </FieldLabel>
            <Input
              value={values.city}
              onValueChange={(v) => onChange("city", v)}
              autoComplete="address-level2"
              placeholder={tr("San Francisco", "TP. Hồ Chí Minh")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="state">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr("State / Province", "Tỉnh / Bang")}
            </FieldLabel>
            <Input
              value={values.state}
              onValueChange={(v) => onChange("state", v)}
              autoComplete="address-level1"
              placeholder={tr("CA", "TP. Hồ Chí Minh")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="zipCode">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr("Zip / Postal Code", "Mã bưu chính")}
            </FieldLabel>
            <Input
              type="text"
              value={values.zipCode}
              onValueChange={(v) => onChange("zipCode", v)}
              autoComplete="postal-code"
              placeholder={tr("94107", "700000")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="coordinates">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr("Coordinates", "Tọa độ")}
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
          {tr("Description Information", "Mô tả")}
        </FieldLegend>

        <Field name="description">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Description", "Mô tả")}
          </FieldLabel>
          <Textarea
            autoResize
            rows={4}
            value={values.description}
            onValueChange={(v) => onChange("description", v)}
            placeholder={tr(
              "Add lead notes, qualification details, or next steps…",
              "Thêm ghi chú, thông tin đánh giá hoặc bước tiếp theo…",
            )}
            className={CRM_FORM_TEXTAREA_CLASS}
          />
        </Field>
      </FieldSet>
    </>
  );
}
