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
import { useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  COMMON_TIMEZONES,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LOCALES,
} from "@/lib/i18n/locales";
import { useTenant } from "@/lib/tenant-context";
import { createOrganizationWorkspace } from "../organization.api";

const LOCALE_NAME_VI: Record<string, string> = {
  en: "Tiếng Anh",
  vi: "Tiếng Việt",
};

const CURRENCY_LABELS_VI: Record<string, string> = {
  USD: "USD — Đô la Mỹ ($)",
  EUR: "EUR — Euro (€)",
  GBP: "GBP — Bảng Anh (£)",
  VND: "VND — Đồng Việt Nam (₫)",
  JPY: "JPY — Yên Nhật (¥)",
  CAD: "CAD — Đô la Canada (CA$)",
  AUD: "AUD — Đô la Úc (A$)",
  SGD: "SGD — Đô la Singapore (S$)",
  CHF: "CHF — Franc Thụy Sĩ (CHF)",
  BRL: "BRL — Real Brazil (R$)",
};

const TIMEZONE_LABELS_VI: Record<string, string> = {
  UTC: "UTC (Giờ phối hợp quốc tế)",
  "America/New_York": "America/New_York (Giờ miền Đông Hoa Kỳ)",
  "America/Chicago": "America/Chicago (Giờ miền Trung Hoa Kỳ)",
  "America/Denver": "America/Denver (Giờ miền Núi Hoa Kỳ)",
  "America/Los_Angeles": "America/Los_Angeles (Giờ Thái Bình Dương)",
  "America/Sao_Paulo": "America/Sao_Paulo (Brasília)",
  "Europe/London": "Europe/London (GMT/BST)",
  "Europe/Paris": "Europe/Paris (CET/CEST)",
  "Europe/Berlin": "Europe/Berlin (CET/CEST)",
  "Asia/Ho_Chi_Minh": "Asia/Ho_Chi_Minh (Giờ Đông Dương)",
  "Asia/Singapore": "Asia/Singapore (SGT)",
  "Asia/Tokyo": "Asia/Tokyo (JST)",
  "Asia/Seoul": "Asia/Seoul (KST)",
  "Australia/Sydney": "Australia/Sydney (AEST/AEDT)",
};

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
  const { tr, locale } = useI18n();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [defaultLocale, setDefaultLocale] = useState("en");
  const [timezone, setTimezone] = useState("UTC");
  const [defaultCurrency, setDefaultCurrency] = useState("USD");
  const [ownerName] = useState(currentActor?.name ?? "");
  const [ownerEmail] = useState(currentActor?.email ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const localeItems = useMemo(
    () =>
      SUPPORTED_LOCALES.map((l) => ({
        value: l.code,
        label:
          locale === "vi"
            ? l.code === "vi"
              ? l.nativeName
              : `${l.nativeName} (${LOCALE_NAME_VI[l.code] ?? l.name})`
            : `${l.nativeName} (${l.name})`,
      })),
    [locale],
  );

  const currencyItems = useMemo(
    () =>
      SUPPORTED_CURRENCIES.map((item) => ({
        value: item.value,
        label:
          locale === "vi"
            ? (CURRENCY_LABELS_VI[item.value] ?? item.label)
            : item.label,
      })),
    [locale],
  );

  const timezoneItems = useMemo(
    () =>
      COMMON_TIMEZONES.map((item) => ({
        value: item.value,
        label:
          locale === "vi"
            ? (TIMEZONE_LABELS_VI[item.value] ?? item.label)
            : item.label,
      })),
    [locale],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await createOrganizationWorkspace(tenantSlug, {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        plan: "FREE",
        defaultLocale,
        timezone,
        defaultCurrency,
        ownerEmail: ownerEmail.trim() || undefined,
        ownerName: ownerName.trim() || undefined,
      });
      toast.success(
        tr(
          `Created organization "${created.name}"`,
          `Đã tạo tổ chức "${created.name}"`,
        ),
      );
      setTenantSlug(created.slug);
      await refreshWorkspace();
      setName("");
      setSlug("");
      setSlugEdited(false);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Failed to create organization", "Không thể tạo tổ chức"),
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
              {tr("Create New Organization", "Tạo tổ chức mới")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {tr(
                "Create a workspace with default roles and regional settings.",
                "Tạo không gian làm việc với vai trò mặc định và cài đặt khu vực.",
              )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr(
              "Close create organization dialog",
              "Đóng hộp thoại tạo tổ chức",
            )}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Organization Name *", "Tên tổ chức *")}
              </FieldLabel>
              <Input
                name="orgName"
                value={name}
                onValueChange={(next) => {
                  setName(next);
                  if (!slugEdited) setSlug(slugify(next));
                }}
                placeholder={tr("Acme Global Inc.", "Công ty TNHH ABC")}
                autoComplete="organization"
                required
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </Field>

            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Workspace Slug *", "Đường dẫn không gian làm việc *")}
              </FieldLabel>
              <Input
                name="orgSlug"
                value={slug}
                onValueChange={(next) => {
                  setSlugEdited(true);
                  setSlug(next.toLowerCase());
                }}
                placeholder={tr("acme-global", "cong-ty-abc")}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900"
              />
              <FieldDescription className="text-xs text-slate-500">
                {tr(
                  "Lowercase letters, numbers, and hyphens.",
                  "Chỉ gồm chữ thường, chữ số và dấu gạch nối.",
                )}
              </FieldDescription>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Default Language", "Ngôn ngữ mặc định")}
              </FieldLabel>
              <Select
                items={localeItems}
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
                  {localeItems.map((item) => (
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
                {tr("Currency", "Tiền tệ")}
              </FieldLabel>
              <Select
                items={currencyItems}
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
                  {currencyItems.map((item) => (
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
              {tr("Timezone", "Múi giờ")}
            </FieldLabel>
            <Select
              items={timezoneItems}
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
                {timezoneItems.map((item) => (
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

          <p className="text-xs text-slate-500">
            {tr(
              "New workspaces start on the Starter plan. You can upgrade anytime in Organization Billing.",
              "Không gian làm việc mới bắt đầu với gói Starter. Bạn có thể nâng cấp bất cứ lúc nào trong mục Thanh toán.",
            )}
          </p>

          <fieldset className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
            <legend className="px-1 text-xs font-semibold text-slate-700">
              {tr("Owner Account", "Tài khoản chủ sở hữu")}
            </legend>
            <p className="px-1 text-xs text-slate-500">
              {tr(
                "The signed-in account will own this workspace.",
                "Tài khoản đang đăng nhập sẽ là chủ sở hữu của không gian làm việc này.",
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  {tr("Owner Name", "Tên chủ sở hữu")}
                </FieldLabel>
                <Input
                  name="ownerName"
                  value={ownerName}
                  readOnly
                  autoComplete="name"
                  placeholder={tr("Maya Lin", "Nguyễn Minh Anh")}
                  className="h-9 w-full rounded-md border border-slate-300 bg-slate-100 px-3 text-sm text-slate-900"
                />
              </Field>
              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  {tr("Owner Email *", "Email chủ sở hữu *")}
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
                  placeholder={tr("owner@company.com", "chusohuu@congty.com")}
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
              {tr("Cancel", "Hủy")}
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting
                ? tr("Creating…", "Đang tạo…")
                : tr("Create Organization", "Tạo tổ chức")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
