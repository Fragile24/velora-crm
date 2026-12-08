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
        toast.success(`Updated campaign ${updated.name}`);
        if (intent === "save-and-new") {
          router.push("/campaigns/new");
        } else {
          router.push(`/campaigns/${updated.id}`);
        }
      } else {
        const created = await createCampaign(values, tenantSlug);
        toast.success(`Created campaign ${created.name}`);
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
        err instanceof Error ? err.message : "Failed to save campaign";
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
      <div className="sticky top-14 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1
              id="campaign-form-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              {mode === "edit"
                ? `Edit Campaign${
                    initialCampaign ? ` — ${initialCampaign.name}` : ""
                  }`
                : "Create Campaign"}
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

        <CampaignInfoSection
          values={values}
          members={members}
          onChange={handleFieldChange}
          nameRef={nameRef}
        />

        <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
          <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
            Description Information
          </FieldLegend>
          <Field name="description">
            <FieldLabel className="text-xs font-medium text-slate-700">
              Description
            </FieldLabel>
            <Textarea
              autoResize
              rows={4}
              value={values.description}
              onValueChange={(value) => handleFieldChange("description", value)}
              placeholder="Add campaign goals, target audience, channels, or notes…"
              className="min-h-28 max-h-72 w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
            />
          </Field>
        </FieldSet>
      </div>
    </form>
  );
}
