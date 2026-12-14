"use client";

import { Button } from "@ui-sdk/react/button";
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
  CRM_FORM_SUBTITLE_CLASS,
  CRM_FORM_TITLE_CLASS,
} from "@/components/crm/form-styles";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { createAccount, updateAccount } from "../accounts.api";
import {
  accountToFormValues,
  EMPTY_ACCOUNT_FORM,
} from "../accounts.constants";
import type { AccountFormValues, AccountRecord } from "../accounts.types";
import { AccountAddressAndDescriptionSection } from "./account-address-section";
import { AccountInfoSection } from "./account-info-section";

interface AccountFormProps {
  mode: "create" | "edit";
  initialAccount?: AccountRecord;
}

export function AccountForm({ mode, initialAccount }: AccountFormProps) {
  const router = useRouter();
  const { tenantSlug, members } = useTenant();
  const { tr } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<"save" | "save-and-new">("save");

  const defaultOwnerId = initialAccount?.ownerId ?? members[0]?.userId ?? "";

  const [values, setValues] = useState<AccountFormValues>(() =>
    initialAccount
      ? accountToFormValues(initialAccount)
      : { ...EMPTY_ACCOUNT_FORM, ownerId: defaultOwnerId },
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleFieldChange = <K extends keyof AccountFormValues>(
    field: K,
    value: AccountFormValues[K],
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
      if (mode === "edit" && initialAccount) {
        const updated = await updateAccount(
          initialAccount.id,
          values,
          tenantSlug,
        );
        toast.success(
          tr(
            `Updated account ${updated.name}`,
            `Đã cập nhật công ty ${updated.name}`,
          ),
        );
        if (intent === "save-and-new") {
          router.push("/accounts/new");
        } else {
          router.push(`/accounts/${updated.id}`);
        }
      } else {
        const created = await createAccount(values, tenantSlug);
        toast.success(
          tr(
            `Created account ${created.name}`,
            `Đã tạo công ty ${created.name}`,
          ),
        );
        if (intent === "save-and-new") {
          setValues({
            ...EMPTY_ACCOUNT_FORM,
            ownerId: values.ownerId || defaultOwnerId,
          });
          nameRef.current?.focus();
        } else {
          router.push("/accounts");
        }
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : tr("Failed to save account", "Không thể lưu công ty");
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
    if (mode === "edit" && initialAccount) {
      router.push(`/accounts/${initialAccount.id}`);
      return;
    }
    router.push("/accounts");
  };

  return (
    <form
      ref={formRef}
      method="POST"
      onSubmit={handleSubmit}
      aria-labelledby="account-form-heading"
      className="flex flex-1 flex-col"
    >
      <div className={CRM_FORM_BAR_CLASS}>
        <div className={CRM_FORM_BAR_INNER_CLASS}>
          <div>
            <h1 id="account-form-heading" className={CRM_FORM_TITLE_CLASS}>
              {mode === "edit"
                ? tr(
                    `Edit Account${initialAccount ? ` — ${initialAccount.name}` : ""}`,
                    `Chỉnh sửa công ty${initialAccount ? ` — ${initialAccount.name}` : ""}`,
                  )
                : tr("Create Account", "Tạo công ty")}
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

        <AccountInfoSection
          values={values}
          members={members}
          onChange={handleFieldChange}
          nameRef={nameRef}
        />

        <AccountAddressAndDescriptionSection
          values={values}
          onChange={handleFieldChange}
        />
      </div>
    </form>
  );
}
