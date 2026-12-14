"use client";

import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { type ThemePreference, useTheme } from "@/lib/theme-context";

export function ThemeToggleButton() {
  const { tr } = useI18n();
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const label = isDark
    ? tr("Switch to light theme", "Chuyển sang giao diện sáng")
    : tr("Switch to dark theme", "Chuyển sang giao diện tối");

  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        aria-pressed={isDark}
        className="relative inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)]"
      >
        <SunIcon
          aria-hidden="true"
          className={`h-4 w-4 transition-[opacity,transform] duration-200 ease-out ${
            isDark
              ? "scale-100 rotate-0 opacity-100"
              : "pointer-events-none absolute scale-50 -rotate-90 opacity-0"
          }`}
        />
        <MoonIcon
          aria-hidden="true"
          className={`h-4 w-4 transition-[opacity,transform] duration-200 ease-out ${
            isDark
              ? "pointer-events-none absolute scale-50 rotate-90 opacity-0"
              : "scale-100 rotate-0 opacity-100"
          }`}
        />
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        sideOffset={6}
        className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export function ThemeModeSelector() {
  const { tr } = useI18n();
  const { theme, systemTheme, setTheme } = useTheme();

  return (
    <SegmentedControl
      aria-label={tr("Interface appearance theme", "Giao diện hiển thị")}
      value={theme}
      onValueChange={(next) => {
        if (next === "system" || next === "light" || next === "dark") {
          setTheme(next as ThemePreference);
        }
      }}
      className="relative isolate inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-1"
    >
      <SegmentedControlIndicator className="theme-seg-indicator rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs" />
      <SegmentedControlItem
        value="system"
        className="relative z-1 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] data-checked:text-[var(--text-primary)]"
      >
        <MonitorIcon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {tr(
            `System (${systemTheme === "dark" ? "Dark" : "Light"})`,
            `Hệ thống (${systemTheme === "dark" ? "Tối" : "Sáng"})`,
          )}
        </span>
      </SegmentedControlItem>
      <SegmentedControlItem
        value="light"
        className="relative z-1 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] data-checked:text-[var(--text-primary)]"
      >
        <SunIcon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tr("Light", "Sáng")}</span>
      </SegmentedControlItem>
      <SegmentedControlItem
        value="dark"
        className="relative z-1 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] data-checked:text-[var(--text-primary)]"
      >
        <MoonIcon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tr("Dark", "Tối")}</span>
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
