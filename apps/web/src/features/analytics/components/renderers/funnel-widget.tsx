"use client";

import { useI18n } from "@/lib/i18n/i18n-context";
import { CHART_COLORS, formatMetricValue } from "../../analytics.format";
import type { FunnelWidgetData } from "../../analytics.types";

interface FunnelWidgetProps {
  data: FunnelWidgetData;
}

export function FunnelWidget({ data }: FunnelWidgetProps) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;

  if (data.stages.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        {tr("No funnel stages available.", "Chưa có giai đoạn phễu nào.")}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{tr("Stage progression", "Tiến độ theo giai đoạn")}</span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 tabular-nums">
          {tr("End-stage share", "Tỷ lệ đạt giai đoạn cuối")}:{" "}
          {data.overallConversionPercent}%
        </span>
      </div>

      <ol className="space-y-2.5">
        {data.stages.map((stage, idx) => {
          const widthPct = Math.max(18, Math.min(100, stage.shareOfTop));
          const color = CHART_COLORS[idx % CHART_COLORS.length];

          return (
            <li
              key={stage.key}
              className="grid grid-cols-1 gap-2 sm:grid-cols-[140px_1fr_130px] sm:items-center"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  {stage.label}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {stage.count} {tr("records", "bản ghi")}
                </p>
              </div>

              <div className="flex justify-center">
                <div
                  className="flex h-9 items-center justify-center rounded-md px-3 text-xs font-semibold text-white transition-[width] duration-300 ease-out tabular-nums"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: color,
                  }}
                >
                  {stage.count > 0
                    ? formatMetricValue(stage.value, data.unit, true, currency, locale)
                    : "0"}
                </div>
              </div>

              <div className="text-right text-xs text-slate-500 tabular-nums">
                {stage.conversionFromPrevious !== null ? (
                  <span>
                    {stage.conversionFromPrevious}%{" "}
                    {tr("from prev", "so với bước trước")}
                  </span>
                ) : (
                  <span>{tr("Entry stage", "Giai đoạn đầu")}</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
