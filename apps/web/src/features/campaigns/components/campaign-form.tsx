"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field";
import { Textarea } from "@ui-sdk/react/textarea";
import { toast } from "@ui-sdk/react/toast";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import {
  CRM_FORM_ALERT_CLASS,
  CRM_FORM_BAR_CLASS,
  CRM_FORM_BAR_INNER_CLASS,
  CRM_FORM_BODY_CLASS,
  CRM_FORM_BTN_OUTLINE_CLASS,
  CRM_FORM_BTN_PRIMARY_CLASS,
  CRM_FORM_BTN_SECONDARY_CLASS,
  CRM_FORM_LABEL_CLASS,
  CRM_FORM_LEGEND_CLASS,
  CRM_FORM_SECTION_CLASS,
  CRM_FORM_SUBTITLE_CLASS,
  CRM_FORM_TEXTAREA_CLASS,
  CRM_FORM_TITLE_CLASS,
} from "@/components/crm/form-styles";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { createCampaign, updateCampaign } from "../campaigns.api";
import {
  campaignToFormValues,
  EMPTY_CAMPAIGN_FORM,
} from "../campaigns.constants";
import type { CampaignFormValues, CampaignRecord } from "../campaigns.types";
import { CampaignInfoSection } from "./campaign-info-section";

interface CampaignFormProps {
  mode: "create" | "edit";
  initialCampaign?: CampaignRecord;
}

export function CampaignForm({ mode, initialCampaign }: CampaignFormProps) {
  const router = useRouter();
  const { tenantSlug, members } = useTenant();
  const { tr } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<"save" | "save-and-new">("save");

  const defaultOwnerId = initialCampaign?.ownerId ?? members[0]?.userId ?? "";

  const [values, setValues] = useState<CampaignFormValues>(() =>
    initialCampaign
      ? campaignToFormValues(initialCampaign)
      : { ...EMPTY_CAMPAIGN_FORM, ownerId: defaultOwnerId },
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleFieldChange = <K extends keyof CampaignFormValues>(
    field: K,
    value: CampaignFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    setSubmitting(true);
    const intent = intentRef.current;

    try {
      if (mode === "edit" && initialCampaign) {
        const updated = await updateCampaign(
          initialCampaign.id,
          values,
          tenantSlug,
        );
        toast.success(
          tr(
            `Updated campaign ${updated.name}`,
            `Đã cập nhật chiến dịch ${updated.name}`,
          ),
        );
        if (intent === "save-and-new") {
          router.push("/campaigns/new");
        } else {
          router.push(`/campaigns/${updated.id}`);
        }
      } else {
        const created = await createCampaign(values, tenantSlug);
        toast.success(
          tr(
            `Created campaign ${created.name}`,
            `Đã tạo chiến dịch ${created.name}`,
          ),
        );
        if (intent === "save-and-new") {
          setValues({
            ...EMPTY_CAMPAIGN_FORM,
            ownerId: values.ownerId || defaultOwnerId,
          });
          nameRef.current?.focus();
        } else {
          router.push("/campaigns");
        }
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : tr("Failed to save campaign", "Không thể lưu chiến dịch");
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const triggerSubmit = (intent: "save" | "save-and-new") => {
    intentRef.current = intent;
    formRef.current?.requestSubmit();
  };

  const handleCancel = () => {
    if (mode === "edit" && initialCampaign) {
      router.push(`/campaigns/${initialCampaign.id}`);
      return;
    }
    router.push("/campaigns");
  };

  return (
    <form
      ref={formRef}
      method="POST"
      onSubmit={handleSubmit}
      aria-labelledby="campaign-form-heading"
      className="flex flex-1 flex-col"
    >
      <div className={CRM_FORM_BAR_CLASS}>
        <div className={CRM_FORM_BAR_INNER_CLASS}>
          <div>
            <h1 id="campaign-form-heading" className={CRM_FORM_TITLE_CLASS}>
              {mode === "edit"
                ? initialCampaign
                  ? tr(
                      `Edit Campaign — ${initialCampaign.name}`,
                      `Chỉnh sửa chiến dịch — ${initialCampaign.name}`,
                    )
                  : tr("Edit Campaign", "Chỉnh sửa chiến dịch")
                : tr("Create Campaign", "Tạo chiến dịch")}
            </h1>
            <p className={CRM_FORM_SUBTITLE_CLASS}>
              {tr("Fields marked with ", "Các trường có dấu ")}
              <span className="text-red-600">*</span>
              {tr(" are required.", " là bắt buộc.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              disabled={submitting}
              onClick={handleCancel}
              className={CRM_FORM_BTN_SECONDARY_CLASS}
            >
              {tr("Cancel", "Hủy")}
            </Button>
            <Button
              type="button"
              disabled={submitting}
              focusableWhenDisabled
              onClick={() => triggerSubmit("save-and-new")}
              className={CRM_FORM_BTN_OUTLINE_CLASS}
            >
              {tr("Save and New", "Lưu và tạo mới")}
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              focusableWhenDisabled
              onClick={() => {
                intentRef.current = "save";
              }}
              className={CRM_FORM_BTN_PRIMARY_CLASS}
            >
              {submitting ? tr("Saving…", "Đang lưu…") : tr("Save", "Lưu")}
            </Button>
          </div>
        </div>
      </div>

      <div className={CRM_FORM_BODY_CLASS}>
        {submitError ? (
          <div role="alert" className={CRM_FORM_ALERT_CLASS}>
            {submitError}
          </div>
        ) : null}

        <CampaignInfoSection
          values={values}
          members={members}
          onChange={handleFieldChange}
          nameRef={nameRef}
        />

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
              onValueChange={(value) => handleFieldChange("description", value)}
              placeholder={tr(
                "Add campaign goals, target audience, channels, or notes…",
                "Thêm mục tiêu chiến dịch, đối tượng mục tiêu, kênh triển khai hoặc ghi chú…",
              )}
              className={CRM_FORM_TEXTAREA_CLASS}
            />
          </Field>
        </FieldSet>
      </div>
    </form>
  );
}
