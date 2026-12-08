"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useTenant } from "@/lib/tenant-context";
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
        toast.success(`Updated lead ${updated.fullName}`);
        if (intent === "save-and-new") {
          router.push("/leads/new");
        } else {
          router.push(`/leads/${updated.id}`);
        }
      } else {
        const created = await createLead(values, tenantSlug);
        toast.success(`Created lead ${created.fullName}`);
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
        err instanceof Error ? err.message : "Failed to save lead";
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
      <div className="sticky top-14 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1
              id="lead-form-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              {mode === "edit"
                ? `Edit Lead${initialLead ? ` — ${initialLead.fullName}` : ""}`
                : "Create Lead"}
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
