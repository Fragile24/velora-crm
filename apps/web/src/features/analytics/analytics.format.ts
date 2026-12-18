import { getLocaleTag, type LocaleCode } from "@/lib/i18n/locales";

export const CHART_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#f97316",
  "#a3a3a3",
] as const;

export function formatMetricValue(
  value: number,
  unit: "number" | "currency" | "percent" = "number",
  compact = false,
  currency = "USD",
  locale: LocaleCode = "en",
): string {
  if (!Number.isFinite(value)) return "0";
  const tag = getLocaleTag(locale);

  if (unit === "percent") {
    return `${value.toFixed(1).replace(/\.0$/, "")}%`;
  }

  if (unit === "currency") {
    if (compact && Math.abs(value) >= 1_000) {
      try {
        return new Intl.NumberFormat(tag, {
          style: "currency",
          currency,
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(value);
      } catch {
        return `${currency} ${value.toFixed(2)}`;
      }
    }
    const fractionDigits =
      currency === "VND" || currency === "JPY"
        ? 0
        : Math.abs(value) >= 100
          ? 0
          : 2;
    try {
      return new Intl.NumberFormat(tag, {
        style: "currency",
        currency,
        maximumFractionDigits: fractionDigits,
      }).format(value);
    } catch {
      return `${currency} ${value.toFixed(2)}`;
    }
  }

  if (compact && Math.abs(value) >= 1_000) {
    return new Intl.NumberFormat(tag, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }

  return new Intl.NumberFormat(tag, {
    maximumFractionDigits: 1,
  }).format(value);
}

export function colSpanToGridClass(colSpan: number): string {
  switch (colSpan) {
    case 3:
      return "md:col-span-6 xl:col-span-3";
    case 4:
      return "md:col-span-6 xl:col-span-4";
    case 5:
      return "md:col-span-12 xl:col-span-5";
    case 6:
      return "md:col-span-12 xl:col-span-6";
    case 7:
      return "md:col-span-12 xl:col-span-7";
    case 8:
      return "md:col-span-12 xl:col-span-8";
    case 12:
      return "md:col-span-12 xl:col-span-12";
    default:
      return "md:col-span-12 xl:col-span-6";
  }
}
