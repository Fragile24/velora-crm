"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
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
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  COMMON_TIMEZONES,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LOCALES,
} from "@/lib/i18n/locales";
import { useTenant } from "@/lib/tenant-context";
import { createOrganizationWorkspace } from "../organization.api";
import type { TenantPlan } from "../organization.types";

const PLAN_OPTIONS: { value: TenantPlan; label: string }[] = [
  { value: "FREE", label: "Free" },
  { value: "PRO", label: "Pro" },
  { value: "ENTERPRISE", label: "Enterprise" },
];

const LOCALE_ITEMS = SUPPORTED_LOCALES.map((l) => ({
  value: l.code,
  label: `${l.nativeName} (${l.name})`,
}));

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateOrganizationDialog({
  open,
  onOpenChange,
}: CreateOrganizationDialogProps) {
  const { tenantSlug, currentActor, setTenantSlug, refreshWorkspace } =
    useTenant();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [plan, setPlan] = useState<TenantPlan>("PRO");
  const [defaultLocale, setDefaultLocale] = useState("en");
  const [timezone, setTimezone] = useState("UTC");
  const [defaultCurrency, setDefaultCurrency] = useState("USD");
  const [ownerName] = useState(currentActor?.name ?? "");
  const [ownerEmail] = useState(currentActor?.email ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await createOrganizationWorkspace(tenantSlug, {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        plan,
        defaultLocale,
        timezone,
        defaultCurrency,
        ownerEmail: ownerEmail.trim() || undefined,
        ownerName: ownerName.trim() || undefined,
      });
      toast.success(`Created organization "${created.name}"`);
      setTenantSlug(created.slug);
      await refreshWorkspace();
      setName("");
      setSlug("");
      setSlugEdited(false);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create organization",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold text-slate-900">
              Create New Organization
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              Provision a dedicated PostgreSQL RLS-isolated workspace with
              default RBAC roles and regional settings.
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close create organization dialog"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Organization Name *
              </FieldLabel>
              <Input
                name="orgName"
                value={name}
                onValueChange={(next) => {
                  setName(next);
                  if (!slugEdited) setSlug(slugify(next));
                }}
                placeholder="Acme Global Inc."
                autoComplete="organization"
                required
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </Field>

            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Workspace Slug *
              </FieldLabel>
              <Input
                name="orgSlug"
                value={slug}
                onValueChange={(next) => {
                  setSlugEdited(true);
                  setSlug(next.toLowerCase());
                }}
                placeholder="acme-global"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900"
              />
              <FieldDescription className="text-xs text-slate-500">
                Lowercase letters, numbers, and hyphens.
              </FieldDescription>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Plan
              </FieldLabel>
              <Select
                items={PLAN_OPTIONS}
                value={plan}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) {
                    setPlan(next as TenantPlan);
                  }
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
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
                Default Language
              </FieldLabel>
              <Select
                items={LOCALE_ITEMS}
                value={defaultLocale}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setDefaultLocale(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {LOCALE_ITEMS.map((item) => (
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
                Currency
              </FieldLabel>
              <Select
                items={[...SUPPORTED_CURRENCIES]}
                value={defaultCurrency}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) {
                    setDefaultCurrency(next);
                  }
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {SUPPORTED_CURRENCIES.map((item) => (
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
          </div>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              Timezone
            </FieldLabel>
            <Select
              items={[...COMMON_TIMEZONES]}
              value={timezone}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setTimezone(next);
              }}
            >
              <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {COMMON_TIMEZONES.map((item) => (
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

          <fieldset className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
            <legend className="px-1 text-xs font-semibold text-slate-700">
              Owner Account
            </legend>
            <p className="px-1 text-xs text-slate-500">
              The signed-in account will own this workspace.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  Owner Name
                </FieldLabel>
                <Input
                  name="ownerName"
                  value={ownerName}
                  readOnly
                  autoComplete="name"
                  placeholder="Maya Lin"
                  className="h-9 w-full rounded-md border border-slate-300 bg-slate-100 px-3 text-sm text-slate-900"
                />
              </Field>
              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  Owner Email *
                </FieldLabel>
                <Input
                  name="ownerEmail"
                  type="email"
                  value={ownerEmail}
                  readOnly
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="owner@company.com"
                  required
                  className="h-9 w-full rounded-md border border-slate-300 bg-slate-100 px-3 text-sm text-slate-900"
                />
              </Field>
            </div>
          </fieldset>

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? "Creating…" : "Create Organization"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
