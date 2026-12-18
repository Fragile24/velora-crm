"use client";

import { useI18n } from "@/lib/i18n/i18n-context";
import { formatMetricValue } from "../../analytics.format";
import type { ComparatorWidgetData } from "../../analytics.types";

interface ComparatorWidgetProps {
  style: string;
  data: ComparatorWidgetData;
}

export function ComparatorWidget({ style, data }: ComparatorWidgetProps) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;

  if (data.rows.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        {tr(
          "No records available to compare.",
          "Không có bản ghi nào để so sánh.",
        )}
      </p>
    );
  }

  if (style === "TABLE") {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
              <th className="py-2 pr-3">{tr("Segment", "Phân khúc")}</th>
              <th className="py-2 px-3 text-right">{data.primaryLabel}</th>
              <th className="py-2 px-3 text-right">{data.secondaryLabel}</th>
              <th className="py-2 pl-3 text-right">{tr("Ratio", "Tỷ lệ")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.rows.map((row) => (
              <tr key={row.key}>
                <td className="py-2.5 pr-3 font-medium text-slate-900">
                  {row.label}
                </td>
                <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 tabular-nums">
                  {formatMetricValue(row.primaryValue, data.unit, true, currency, locale)}
                </td>
                <td className="py-2.5 px-3 text-right text-slate-700 tabular-nums">
                  {formatMetricValue(row.secondaryValue, data.unit, true, currency, locale)}
                </td>
                <td className="py-2.5 pl-3 text-right text-xs font-medium text-slate-500 tabular-nums">
                  {row.ratioPercent !== null ? `${row.ratioPercent}%` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.rows.flatMap((row) => [row.primaryValue, row.secondaryValue]),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          {data.primaryLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
          {data.secondaryLabel}
        </span>
      </div>

      <div className="space-y-3.5">
        {data.rows.map((row) => {
          const pPct = Math.max(
            row.primaryValue > 0 ? 4 : 0,
            Math.round((row.primaryValue / maxVal) * 100),
          );
          const sPct = Math.max(
            row.secondaryValue > 0 ? 4 : 0,
            Math.round((row.secondaryValue / maxVal) * 100),
          );
          return (
            <div key={row.key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-slate-900">
                  {row.label}
                </span>
                <span className="shrink-0 text-slate-500 tabular-nums">
                  {formatMetricValue(row.primaryValue, data.unit, true, currency, locale)}{" "}
                  {tr("vs", "so với")}{" "}
                  {formatMetricValue(row.secondaryValue, data.unit, true, currency, locale)}
                  {row.ratioPercent !== null ? ` (${row.ratioPercent}%)` : ""}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-300 ease-out"
                    style={{ width: `${pPct}%` }}
                  />
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-[width] duration-300 ease-out"
                    style={{ width: `${sPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
