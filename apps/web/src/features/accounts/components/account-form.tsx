"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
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
        toast.success(`Updated account ${updated.name}`);
        if (intent === "save-and-new") {
          router.push("/accounts/new");
        } else {
          router.push(`/accounts/${updated.id}`);
        }
      } else {
        const created = await createAccount(values, tenantSlug);
        toast.success(`Created account ${created.name}`);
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
        err instanceof Error ? err.message : "Failed to save account";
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
      <div className="sticky top-14 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1
              id="account-form-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              {mode === "edit"
                ? `Edit Account${initialAccount ? ` — ${initialAccount.name}` : ""}`
                : "Create Account"}
            </h1>
            <p className="text-xs text-slate-500">
              Fields marked with <span className="text-red-600">*</span> are
              required.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              disabled={submitting}
              onClick={handleCancel}
              className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </Button>

            <Button
              type="button"
              disabled={submitting}
              focusableWhenDisabled
              onClick={() => triggerSubmit("save-and-new")}
              className="inline-flex h-9 items-center rounded-md border border-blue-700 bg-white px-3.5 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
            >
              Save and New
            </Button>

            <Button
              type="submit"
              disabled={submitting}
              focusableWhenDisabled
              onClick={() => {
                intentRef.current = "save";
              }}
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
        {submitError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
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
