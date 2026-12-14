"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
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
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { createContact, listAccountOptions, updateContact } from "../contacts.api";
import {
  EMPTY_CONTACT_FORM,
  contactToFormValues,
} from "../contacts.constants";
import type {
  AccountOption,
  ContactFormValues,
  ContactRecord,
} from "../contacts.types";
import { ContactAddressAndDescriptionSection } from "./contact-address-section";
import { ContactInfoSection } from "./contact-info-section";

interface ContactFormProps {
  mode: "create" | "edit";
  initialContact?: ContactRecord;
}

export function ContactForm({ mode, initialContact }: ContactFormProps) {
  const router = useRouter();
  const { tenantSlug, members } = useTenant();
  const { tr } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<"save" | "save-and-new">("save");

  const defaultOwnerId = initialContact?.ownerId ?? members[0]?.userId ?? "";

  const [values, setValues] = useState<ContactFormValues>(() =>
    initialContact
      ? contactToFormValues(initialContact)
      : { ...EMPTY_CONTACT_FORM, ownerId: defaultOwnerId },
  );
  const [accountOptions, setAccountOptions] = useState<AccountOption[]>(() =>
    initialContact?.account ? [initialContact.account] : [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    listAccountOptions(tenantSlug, controller.signal)
      .then((options) => {
        setAccountOptions((current) => {
          const merged = new Map(
            options.map((option) => [option.id, option] as const),
          );
          for (const option of current) {
            if (!merged.has(option.id)) merged.set(option.id, option);
          }
          return [...merged.values()];
        });
      })
      .catch(() => {
        // Keep the form usable when the account directory is offline.
      });
    return () => controller.abort();
  }, [tenantSlug]);

  const handleFieldChange = <K extends keyof ContactFormValues>(
    field: K,
    value: ContactFormValues[K],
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
      if (mode === "edit" && initialContact) {
        const updated = await updateContact(
          initialContact.id,
          values,
          tenantSlug,
        );
        toast.success(
          tr(
            `Updated contact ${updated.fullName}`,
            `Đã cập nhật liên hệ ${updated.fullName}`,
          ),
        );
        if (intent === "save-and-new") {
          router.push("/contacts/new");
        } else {
          router.push(`/contacts/${updated.id}`);
        }
      } else {
        const created = await createContact(values, tenantSlug);
        toast.success(
          tr(
            `Created contact ${created.fullName}`,
            `Đã tạo liên hệ ${created.fullName}`,
          ),
        );
        if (intent === "save-and-new") {
          setValues({
            ...EMPTY_CONTACT_FORM,
            ownerId: values.ownerId || defaultOwnerId,
          });
          firstNameRef.current?.focus();
        } else {
          router.push("/contacts");
        }
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : tr("Failed to save contact", "Không thể lưu liên hệ");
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
    if (mode === "edit" && initialContact) {
      router.push(`/contacts/${initialContact.id}`);
      return;
    }
    router.push("/contacts");
  };

  return (
    <form
      ref={formRef}
      method="POST"
      onSubmit={handleSubmit}
      aria-labelledby="contact-form-heading"
      className="flex flex-1 flex-col"
    >
      <div className={CRM_FORM_BAR_CLASS}>
        <div className={CRM_FORM_BAR_INNER_CLASS}>
          <div>
            <h1 id="contact-form-heading" className={CRM_FORM_TITLE_CLASS}>
              {mode === "edit"
                ? initialContact
                  ? tr(
                      `Edit Contact — ${initialContact.fullName}`,
                      `Chỉnh sửa liên hệ — ${initialContact.fullName}`,
                    )
                  : tr("Edit Contact", "Chỉnh sửa liên hệ")
                : tr("Create Contact", "Tạo liên hệ")}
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

        <ContactInfoSection
          values={values}
          members={members}
          accountOptions={accountOptions}
          onChange={handleFieldChange}
          firstNameRef={firstNameRef}
        />

        <ContactAddressAndDescriptionSection
          values={values}
          onChange={handleFieldChange}
        />
      </div>
    </form>
  );
}
