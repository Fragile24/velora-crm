"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, ChevronDownIcon, LanguagesIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  type LocaleCode,
  SUPPORTED_LOCALES,
} from "@/lib/i18n/locales";
import { useTenant } from "@/lib/tenant-context";

const LANGUAGE_ITEMS = SUPPORTED_LOCALES.map((locale) => ({
  value: locale.code,
  label: locale.nativeName,
}));

export function LanguageSwitcher({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { authStatus, currentActor } = useTenant();
  const { locale, setPersonalLocale, setPreviewLocale, t } = useI18n();

  const handleChange = (next: string | null) => {
    if (!next) return;
    const code = next as LocaleCode;
    if (authStatus === "authenticated" && currentActor) {
      void setPersonalLocale(code).catch(() => {
        toast.error(t("header.languageUpdateFailed"));
      });
    } else {
      setPreviewLocale(code);
    }
  };

  return (
    <Select
      items={LANGUAGE_ITEMS}
      value={locale}
      onValueChange={handleChange}
    >
      <SelectTrigger
        aria-label={t("header.language")}
        className={`inline-flex h-8 items-center justify-between gap-2 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)] ${
          compact ? "w-auto" : "min-w-28"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <LanguagesIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <SelectValue />
        </span>
        <ChevronDownIcon
          className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
          aria-hidden="true"
        />
      </SelectTrigger>
      <SelectContent
        align="end"
        sideOffset={4}
        className="min-w-36 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-1 shadow-lg"
      >
        {LANGUAGE_ITEMS.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm text-[var(--text-secondary)] data-highlighted:bg-[var(--surface-hover)] data-highlighted:text-[var(--text-primary)]"
          >
            {item.label}
            <SelectItemIndicator>
              <CheckIcon
                className="h-4 w-4 text-[var(--accent-text)]"
                aria-hidden="true"
              />
            </SelectItemIndicator>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
