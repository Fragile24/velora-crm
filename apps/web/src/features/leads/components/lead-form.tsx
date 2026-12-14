"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  CRM_FORM_ALERT_CLASS,
  CRM_FORM_BAR_CLASS,
  CRM_FORM_BAR_INNER_CLASS,
  CRM_FORM_BODY_CLASS,
  CRM_FORM_BTN_OUTLINE_CLASS,
  CRM_FORM_BTN_PRIMARY_CLASS,
  CRM_FORM_BTN_SECONDARY_CLASS,
  CRM_FORM_SUBTITLE_CLASS,
  CRM_FORM_TITLE_CLASS,
} from "@/components/crm/form-styles";
import { createLead, updateLead } from "../leads.api";
import { EMPTY_LEAD_FORM, leadToFormValues } from "../leads.constants";
import type { LeadFormValues, LeadRecord } from "../leads.types";
import { LeadAddressAndDescriptionSection } from "./lead-address-section";
import { LeadInfoSection } from "./lead-info-section";

interface LeadFormProps {
  mode: "create" | "edit";
  initialLead?: LeadRecord;
}

export function LeadForm({ mode, initialLead }: LeadFormProps) {
  const router = useRouter();
  const { tenantSlug, members } = useTenant();
  const { tr } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<"save" | "save-and-new">("save");

  const defaultOwnerId = initialLead?.ownerId ?? members[0]?.userId ?? "";

  const [values, setValues] = useState<LeadFormValues>(() =>
    initialLead
      ? leadToFormValues(initialLead)
      : { ...EMPTY_LEAD_FORM, ownerId: defaultOwnerId },
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleFieldChange = <K extends keyof LeadFormValues>(
    field: K,
    value: LeadFormValues[K],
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
      if (mode === "edit" && initialLead) {
        const updated = await updateLead(initialLead.id, values, tenantSlug);
        toast.success(
          tr(
            `Updated lead ${updated.fullName}`,
            `Đã cập nhật khách hàng tiềm năng ${updated.fullName}`,
          ),
        );
        if (intent === "save-and-new") {
          router.push("/leads/new");
        } else {
          router.push(`/leads/${updated.id}`);
        }
      } else {
        const created = await createLead(values, tenantSlug);
        toast.success(
          tr(
            `Created lead ${created.fullName}`,
            `Đã tạo khách hàng tiềm năng ${created.fullName}`,
          ),
        );
        if (intent === "save-and-new") {
          setValues({
            ...EMPTY_LEAD_FORM,
            ownerId: values.ownerId || defaultOwnerId,
          });
          firstNameRef.current?.focus();
        } else {
          router.push("/leads");
        }
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : tr("Failed to save lead", "Không thể lưu khách hàng tiềm năng");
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
    if (mode === "edit" && initialLead) {
      router.push(`/leads/${initialLead.id}`);
      return;
    }
    router.push("/leads");
  };

  return (
    <form
      ref={formRef}
      method="POST"
      onSubmit={handleSubmit}
      aria-labelledby="lead-form-heading"
      className="flex flex-1 flex-col"
    >
      <div className={CRM_FORM_BAR_CLASS}>
        <div className={CRM_FORM_BAR_INNER_CLASS}>
          <div>
            <h1 id="lead-form-heading" className={CRM_FORM_TITLE_CLASS}>
              {mode === "edit"
                ? tr(
                    `Edit Lead${initialLead ? ` — ${initialLead.fullName}` : ""}`,
                    `Chỉnh sửa khách hàng tiềm năng${initialLead ? ` — ${initialLead.fullName}` : ""}`,
                  )
                : tr("Create Lead", "Tạo khách hàng tiềm năng")}
            </h1>
            <p className={CRM_FORM_SUBTITLE_CLASS}>
              {tr("Fields marked with", "Các trường có dấu")}{" "}
              <span className="text-red-600">*</span>{" "}
              {tr("are required.", "là bắt buộc.")}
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

        <LeadInfoSection
          values={values}
          members={members}
          onChange={handleFieldChange}
          firstNameRef={firstNameRef}
        />

        <LeadAddressAndDescriptionSection
          values={values}
          onChange={handleFieldChange}
        />
      </div>
    </form>
  );
}
