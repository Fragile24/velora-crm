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
import {
  createDeal,
  listAccountOptions,
  listContactOptions,
  updateDeal,
} from "../deals.api";
import { dealToFormValues, EMPTY_DEAL_FORM } from "../deals.constants";
import type {
  AccountOption,
  ContactOption,
  DealFormValues,
  DealRecord,
} from "../deals.types";
import { DealDescriptionSection } from "./deal-description-section";
import { DealInfoSection } from "./deal-info-section";

interface DealFormProps {
  mode: "create" | "edit";
  initialDeal?: DealRecord;
}

export function DealForm({ mode, initialDeal }: DealFormProps) {
  const router = useRouter();
  const { tenantSlug, members } = useTenant();
  const { tr } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<"save" | "save-and-new">("save");

  const defaultOwnerId = initialDeal?.ownerId ?? members[0]?.userId ?? "";

  const [values, setValues] = useState<DealFormValues>(() =>
    initialDeal
      ? dealToFormValues(initialDeal)
      : { ...EMPTY_DEAL_FORM, ownerId: defaultOwnerId },
  );
  const [accountOptions, setAccountOptions] = useState<AccountOption[]>(() =>
    initialDeal?.account ? [initialDeal.account] : [],
  );
  const [contactOptions, setContactOptions] = useState<ContactOption[]>(() =>
    initialDeal?.contact
      ? [
          {
            id: initialDeal.contact.id,
            fullName: initialDeal.contact.fullName,
            accountId: initialDeal.accountId,
            accountName: initialDeal.accountName,
            email: initialDeal.contact.email,
          },
        ]
      : [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.allSettled([
      listAccountOptions(tenantSlug, controller.signal),
      listContactOptions(tenantSlug, controller.signal),
    ]).then(([accountsResult, contactsResult]) => {
      if (controller.signal.aborted) return;
      if (accountsResult.status === "fulfilled") {
        const accounts = accountsResult.value;
        setAccountOptions((current) => {
          const merged = new Map(
            accounts.map((account) => [account.id, account] as const),
          );
          for (const account of current) {
            if (!merged.has(account.id)) merged.set(account.id, account);
          }
          return [...merged.values()];
        });
      }
      if (contactsResult.status === "fulfilled") {
        const contacts = contactsResult.value;
        setContactOptions((current) => {
          const merged = new Map(
            contacts.map((contact) => [contact.id, contact] as const),
          );
          for (const contact of current) {
            if (!merged.has(contact.id)) merged.set(contact.id, contact);
          }
          return [...merged.values()];
        });
      }
    });
    return () => controller.abort();
  }, [tenantSlug]);

  const handleFieldChange = <K extends keyof DealFormValues>(
    field: K,
    value: DealFormValues[K],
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
      if (mode === "edit" && initialDeal) {
        const updated = await updateDeal(
          initialDeal.id,
          values,
          tenantSlug,
        );
        toast.success(
          tr(`Updated deal ${updated.title}`, `Đã cập nhật cơ hội ${updated.title}`),
        );
        if (intent === "save-and-new") {
          router.push("/deals/new");
        } else {
          router.push(`/deals/${updated.id}`);
        }
      } else {
        const created = await createDeal(values, tenantSlug);
        toast.success(
          tr(`Created deal ${created.title}`, `Đã tạo cơ hội ${created.title}`),
        );
        if (intent === "save-and-new") {
          setValues({
            ...EMPTY_DEAL_FORM,
            ownerId: values.ownerId || defaultOwnerId,
          });
          titleRef.current?.focus();
        } else {
          router.push("/deals");
        }
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : tr("Failed to save deal", "Không thể lưu cơ hội");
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
    if (mode === "edit" && initialDeal) {
      router.push(`/deals/${initialDeal.id}`);
      return;
    }
    router.push("/deals");
  };

  return (
    <form
      ref={formRef}
      method="POST"
      onSubmit={handleSubmit}
      aria-labelledby="deal-form-heading"
      className="flex flex-1 flex-col"
    >
      <div className={CRM_FORM_BAR_CLASS}>
        <div className={CRM_FORM_BAR_INNER_CLASS}>
          <div>
            <h1 id="deal-form-heading" className={CRM_FORM_TITLE_CLASS}>
              {mode === "edit"
                ? `${tr("Edit Deal", "Chỉnh sửa cơ hội")}${initialDeal ? ` — ${initialDeal.title}` : ""}`
                : tr("Create Deal", "Tạo cơ hội")}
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

        <DealInfoSection
          values={values}
          members={members}
          accountOptions={accountOptions}
          contactOptions={contactOptions}
          onChange={handleFieldChange}
          titleRef={titleRef}
        />

        <DealDescriptionSection
          values={values}
          onChange={handleFieldChange}
        />
      </div>
    </form>
  );
}
