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
): string {
  if (!Number.isFinite(value)) return "0";

  if (unit === "percent") {
    return `${value.toFixed(1).replace(/\.0$/, "")}%`;
  }

  if (unit === "currency") {
    if (compact) {
      const abs = Math.abs(value);
      const prefix = value < 0 ? "-$" : "$";
      if (abs >= 1_000_000_000) {
        return `${prefix}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
      }
      if (abs >= 1_000_000) {
        return `${prefix}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
      }
      if (abs >= 1_000) {
        return `${prefix}${(abs / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
      }
    }
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 2,
    }).format(value);
  }

  if (compact && Math.abs(value) >= 1_000) {
    return new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }

  return new Intl.NumberFormat("en-US", {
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
