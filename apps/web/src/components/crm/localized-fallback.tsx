"use client";

import { useI18n } from "@/lib/i18n/i18n-context";

export function LocalizedFallback({
  en,
  vi,
  className = "p-8 text-sm text-slate-500",
}: {
  en: string;
  vi: string;
  className?: string;
}) {
  const { tr } = useI18n();
  return <div className={className}>{tr(en, vi)}</div>;
}
