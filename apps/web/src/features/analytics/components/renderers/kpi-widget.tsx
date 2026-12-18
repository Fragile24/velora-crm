"use client";

import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { CHART_COLORS, formatMetricValue } from "../../analytics.format";
import type { KpiWidgetData } from "../../analytics.types";

interface KpiWidgetProps {
  style: string;
  data: KpiWidgetData;
}

export function KpiWidget({ style, data }: KpiWidgetProps) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;

  if (style === "RANKING" && data.rankings) {
    const maxVal = Math.max(1, ...data.rankings.map((item) => item.value));
    return (
      <div className="space-y-3">
        {data.rankings.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            {tr(
              "No matching records in this filter window.",
              "Không có bản ghi nào khớp với bộ lọc hiện tại.",
            )}
          </p>
        ) : (
          <ol className="space-y-3">
            {data.rankings.map((entry, index) => {
              const pct = Math.max(6, Math.round((entry.value / maxVal) * 100));
              return (
                <li key={`${entry.label}-${index}`} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2 font-medium text-slate-900">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700 tabular-nums">
                        {index + 1}
                      </span>
                      <span className="truncate">{entry.label}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                      {formatMetricValue(entry.value, data.unit, true, currency, locale)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-[width] duration-300 ease-out"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          CHART_COLORS[index % CHART_COLORS.length],
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    );
  }

  const delta = data.deltaPercent;
  const deltaPositive = delta !== null && delta > 0;
  const deltaNegative = delta !== null && delta < 0;

  return (
    <div className="flex flex-col justify-between gap-3 pt-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
          {formatMetricValue(data.value, data.unit, data.value >= 100_000, currency, locale)}
        </p>

        {style === "GROWTH" ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ${
              deltaPositive
                ? "bg-emerald-50 text-emerald-700"
                : deltaNegative
                  ? "bg-red-50 text-red-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            {deltaPositive ? (
              <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : deltaNegative ? (
              <ArrowDownRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <MinusIcon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {delta !== null
                ? `${delta > 0 ? "+" : ""}${delta}%`
                : tr("Steady", "Ổn định")}
            </span>
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="tabular-nums">
          {data.recordCount.toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}{" "}
          {tr("records", "bản ghi")}
        </span>
        {style === "SCORECARD" ? (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 tabular-nums">
            {tr("Exact", "Chính xác")}:{" "}
            {formatMetricValue(data.value, data.unit, false, currency, locale)}
          </span>
        ) : data.previousValue > 0 ? (
          <span className="tabular-nums">
            {tr("Prior", "Kỳ trước")}:{" "}
            {formatMetricValue(data.previousValue, data.unit, true, currency, locale)}
          </span>
        ) : null}
      </div>
    </div>
  );
}
