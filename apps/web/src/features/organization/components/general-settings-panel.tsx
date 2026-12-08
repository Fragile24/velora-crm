"use client";

import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Textarea } from "@ui-sdk/react/textarea";
import { toast } from "@ui-sdk/react/toast";
import { Building2Icon, CheckIcon, ChevronDownIcon, PlusIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { updateOrganizationSettings } from "../organization.api";
import type { OrganizationSettings, TenantPlan } from "../organization.types";
import { CreateOrganizationDialog } from "./create-organization-dialog";

const PLAN_OPTIONS: { value: TenantPlan; label: string }[] = [
  { value: "FREE", label: "Free" },
  { value: "PRO", label: "Pro" },
  { value: "ENTERPRISE", label: "Enterprise" },
];

interface GeneralSettingsPanelProps {
  settings: OrganizationSettings;
  onUpdated: (next: OrganizationSettings) => void;
}

export function GeneralSettingsPanel({
  settings,
  onUpdated,
}: GeneralSettingsPanelProps) {
  const { tenantSlug, can, refreshWorkspace } = useTenant();
  const { t } = useI18n();
  const canEdit = can("organization:update");

  const [name, setName] = useState(settings.name);
  const [plan, setPlan] = useState<TenantPlan>(settings.plan);
  const [industry, setIndustry] = useState(settings.industry ?? "");
  const [website, setWebsite] = useState(settings.website ?? "");
  const [phone, setPhone] = useState(settings.phone ?? "");
  const [description, setDescription] = useState(settings.description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canEdit) return;
    setError(null);
    setSaving(true);
    try {
      const updated = await updateOrganizationSettings(tenantSlug, {
        name: name.trim(),
        plan,
        industry: industry.trim() || null,
        website: website.trim() || null,
        phone: phone.trim() || null,
        description: description.trim() || null,
      });
      onUpdated(updated);
      await refreshWorkspace();
      toast.success("Organization profile saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="org-general-heading"
              className="text-base font-semibold text-slate-900"
            >
              {t("org.general.title")}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {t("org.general.subtitle")}
            </p>
          </div>

          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            {t("org.general.createOrg")}
          </Button>
        </div>

        {!canEdit ? (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
            {t("org.readonlyNotice")}
          </p>
        ) : null}

        <form
          onSubmit={handleSubmit}
          aria-labelledby="org-general-heading"
          className="mt-5 max-w-2xl space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Organization Name *
              </FieldLabel>
              <Input
                name="name"
                value={name}
                onValueChange={setName}
                autoComplete="organization"
                required
                disabled={!canEdit}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </Field>

            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Workspace Slug
              </FieldLabel>
              <Input
                name="slug"
                value={settings.slug}
                readOnly
                className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-600"
              />
              <FieldDescription className="text-xs text-slate-500">
                Used in the tenant isolation header (`x-tenant-slug`).
              </FieldDescription>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Subscription Plan
              </FieldLabel>
              <Select
                items={PLAN_OPTIONS}
                value={plan}
                disabled={!canEdit}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) {
                    setPlan(next as TenantPlan);
                  }
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {PLAN_OPTIONS.map((item) => (
                    <SelectItem
                      key={item.value}
                      value={item.value}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      {item.label}
                      <SelectItemIndicator>
                        <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Industry
              </FieldLabel>
              <Input
                name="industry"
                value={industry}
                onValueChange={setIndustry}
                disabled={!canEdit}
                placeholder="SaaS, Manufacturing, Finance…"
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Website
              </FieldLabel>
              <Input
                name="website"
                type="url"
                value={website}
                onValueChange={setWebsite}
                disabled={!canEdit}
                autoComplete="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://velora.io"
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100"
              />
            </Field>

            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Primary Phone
              </FieldLabel>
              <Input
                name="phone"
                type="tel"
                value={phone}
                onValueChange={setPhone}
                disabled={!canEdit}
                autoComplete="tel"
                placeholder="+1-415-555-0100"
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              Workspace Description
            </FieldLabel>
            <Textarea
              name="description"
              value={description}
              onValueChange={setDescription}
              disabled={!canEdit}
              rows={3}
              placeholder="Briefly describe this organization workspace and regional teams…"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100"
            />
          </Field>

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          {canEdit ? (
            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <Button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <Building2Icon className="h-4 w-4" aria-hidden="true" />
                {saving ? "Saving…" : t("org.general.save")}
              </Button>
            </div>
          ) : null}
        </form>
      </div>

      <CreateOrganizationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </div>
  );
}
