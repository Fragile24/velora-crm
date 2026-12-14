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
              onValueChange={(value) => onChange("country", value)}
              autoComplete="country-name"
              placeholder={tr("United States", "Việt Nam")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="building">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr(
                "Flat / House No. / Building / Apartment Name",
                "Số nhà / Căn hộ / Tòa nhà",
              )}
            </FieldLabel>
            <Input
              value={values.building}
              onValueChange={(value) => onChange("building", value)}
              autoComplete="address-line2"
              placeholder={tr(
                "Suite 900, Pier 70",
                "Tầng 12, Tòa nhà Bitexco",
              )}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field name="street">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr("Street Address", "Đường / Phố")}
            </FieldLabel>
            <Input
              value={values.street}
              onValueChange={(value) => onChange("street", value)}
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
              onValueChange={(value) => onChange("city", value)}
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
              onValueChange={(value) => onChange("state", value)}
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
              onValueChange={(value) => onChange("zipCode", value)}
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
              onValueChange={(value) => onChange("coordinates", value)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={tr("37.7582, -122.3853", "10.7717, 106.7044")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>
        </div>
      </FieldSet>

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
              "Add account notes, buying committee, or relationship history…",
              "Thêm ghi chú về công ty, nhóm ra quyết định hoặc lịch sử hợp tác…",
            )}
            className={CRM_FORM_TEXTAREA_CLASS}
          />
        </Field>
      </FieldSet>
    </>
  );
}
