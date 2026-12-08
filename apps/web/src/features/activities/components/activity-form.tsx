"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTenant } from "@/lib/tenant-context";
import {
  createActivity,
  listAccountOptions,
  listContactOptions,
  listDealOptions,
  updateActivity,
} from "../activities.api";
import {
  ACTIVITY_MODULE_CONFIG,
  activityToFormValues,
  createEmptyActivityForm,
} from "../activities.constants";
import type {
  AccountOption,
  ActivityFormValues,
  ActivityModuleType,
  ActivityRecord,
  ContactOption,
  DealOption,
} from "../activities.types";
import { ActivityDescriptionSection } from "./activity-description-section";
import { ActivityInfoSection } from "./activity-info-section";

interface ActivityFormProps {
  moduleType: ActivityModuleType;
  mode: "create" | "edit";
  initialActivity?: ActivityRecord;
}

export function ActivityForm({
  moduleType,
  mode,
  initialActivity,
}: ActivityFormProps) {
  const config = ACTIVITY_MODULE_CONFIG[moduleType];
  const router = useRouter();
  const { tenantSlug, members } = useTenant();
  const formRef = useRef<HTMLFormElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<"save" | "save-and-new">("save");

  const defaultOwnerId = initialActivity?.ownerId ?? members[0]?.userId ?? "";

  const [values, setValues] = useState<ActivityFormValues>(() =>
    initialActivity
      ? activityToFormValues(initialActivity, moduleType)
      : { ...createEmptyActivityForm(moduleType), ownerId: defaultOwnerId },
  );
  const [accountOptions, setAccountOptions] = useState<AccountOption[]>(() =>
    initialActivity?.account ? [initialActivity.account] : [],
  );
  const [contactOptions, setContactOptions] = useState<ContactOption[]>(() =>
    initialActivity?.contact
      ? [
          {
            id: initialActivity.contact.id,
            fullName: initialActivity.contact.fullName,
            accountId: initialActivity.accountId,
            accountName: initialActivity.accountName,
          },
        ]
      : [],
  );
  const [dealOptions, setDealOptions] = useState<DealOption[]>(() =>
    initialActivity?.deal
      ? [
          {
            id: initialActivity.deal.id,
            title: initialActivity.deal.title,
            accountId: initialActivity.accountId,
          },
        ]
      : [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listAccountOptions(tenantSlug, controller.signal),
      listContactOptions(tenantSlug, controller.signal),
      listDealOptions(tenantSlug, controller.signal),
    ])
      .then(([accounts, contacts, deals]) => {
        setAccountOptions((current) => {
          const merged = new Map(
            accounts.map((account) => [account.id, account] as const),
          );
          for (const account of current) {
            if (!merged.has(account.id)) merged.set(account.id, account);
          }
          return [...merged.values()];
        });
        setContactOptions((current) => {
          const merged = new Map(
            contacts.map((contact) => [contact.id, contact] as const),
          );
          for (const contact of current) {
            if (!merged.has(contact.id)) merged.set(contact.id, contact);
          }
          return [...merged.values()];
        });
        setDealOptions((current) => {
          const merged = new Map(
            deals.map((deal) => [deal.id, deal] as const),
          );
          for (const deal of current) {
            if (!merged.has(deal.id)) merged.set(deal.id, deal);
          }
          return [...merged.values()];
        });
      })
      .catch(() => {
        // Keep the form usable when related directories are offline.
      });
    return () => controller.abort();
  }, [tenantSlug]);

  const handleFieldChange = <K extends keyof ActivityFormValues>(
    field: K,
    value: ActivityFormValues[K],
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
      if (mode === "edit" && initialActivity) {
        const updated = await updateActivity(
          moduleType,
          initialActivity.id,
          values,
          tenantSlug,
        );
        toast.success(`Updated ${config.singular.toLowerCase()} ${updated.subject}`);
        if (intent === "save-and-new") {
          router.push(`${config.basePath}/new`);
        } else {
          router.push(`${config.basePath}/${updated.id}`);
        }
      } else {
        const created = await createActivity(moduleType, values, tenantSlug);
        toast.success(
          `Created ${config.singular.toLowerCase()} ${created.subject}`,
        );
        if (intent === "save-and-new") {
          setValues({
            ...createEmptyActivityForm(moduleType),
            ownerId: values.ownerId || defaultOwnerId,
          });
          subjectRef.current?.focus();
        } else {
          router.push(config.basePath);
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save record";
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
    if (mode === "edit" && initialActivity) {
      router.push(`${config.basePath}/${initialActivity.id}`);
      return;
    }
    router.push(config.basePath);
  };

  return (
    <form
      ref={formRef}
      method="POST"
      onSubmit={handleSubmit}
      aria-labelledby="activity-form-heading"
      className="flex flex-1 flex-col"
    >
      <div className="sticky top-14 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1
              id="activity-form-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              {mode === "edit"
                ? `Edit ${config.singular}${
                    initialActivity ? ` — ${initialActivity.subject}` : ""
                  }`
                : `Create ${config.singular}`}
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

        <ActivityInfoSection
          moduleType={moduleType}
          values={values}
          members={members}
          accountOptions={accountOptions}
          contactOptions={contactOptions}
          dealOptions={dealOptions}
          onChange={handleFieldChange}
          subjectRef={subjectRef}
        />

        <ActivityDescriptionSection
          values={values}
          onChange={handleFieldChange}
        />
      </div>
    </form>
  );
}
