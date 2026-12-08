"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTenant } from "@/lib/tenant-context";
import {
  createDeal,
  listCompanyOptions,
  listContactOptions,
  updateDeal,
} from "../deals.api";
import { dealToFormValues, EMPTY_DEAL_FORM } from "../deals.constants";
import type {
  CompanyOption,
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
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<"save" | "save-and-new">("save");

  const defaultOwnerId = initialDeal?.ownerId ?? members[0]?.userId ?? "";

  const [values, setValues] = useState<DealFormValues>(() =>
    initialDeal
      ? dealToFormValues(initialDeal)
      : { ...EMPTY_DEAL_FORM, ownerId: defaultOwnerId },
  );
  const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>(() =>
    initialDeal?.company ? [initialDeal.company] : [],
  );
  const [contactOptions, setContactOptions] = useState<ContactOption[]>(() =>
    initialDeal?.contact
      ? [
          {
            id: initialDeal.contact.id,
            fullName: initialDeal.contact.fullName,
            companyId: initialDeal.companyId,
            companyName: initialDeal.companyName,
            email: initialDeal.contact.email,
          },
        ]
      : [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listCompanyOptions(tenantSlug, controller.signal),
      listContactOptions(tenantSlug, controller.signal),
    ])
      .then(([companies, contacts]) => {
        setCompanyOptions((current) => {
          const merged = new Map(
            companies.map((company) => [company.id, company] as const),
          );
          for (const company of current) {
            if (!merged.has(company.id)) merged.set(company.id, company);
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
      })
      .catch(() => {
        // Keep the form usable when the company/contact directories are offline.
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
        toast.success(`Updated deal ${updated.title}`);
        if (intent === "save-and-new") {
          router.push("/deals/new");
        } else {
          router.push(`/deals/${updated.id}`);
        }
      } else {
        const created = await createDeal(values, tenantSlug);
        toast.success(`Created deal ${created.title}`);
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
        err instanceof Error ? err.message : "Failed to save deal";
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
      <div className="sticky top-14 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1
              id="deal-form-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              {mode === "edit"
                ? `Edit Deal${initialDeal ? ` — ${initialDeal.title}` : ""}`
                : "Create Deal"}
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

        <DealInfoSection
          values={values}
          members={members}
          companyOptions={companyOptions}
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
