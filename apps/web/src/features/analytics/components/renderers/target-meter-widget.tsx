"use client";

import { useI18n } from "@/lib/i18n/i18n-context";
import { formatMetricValue } from "../../analytics.format";
import type { TargetMeterWidgetData } from "../../analytics.types";

interface TargetMeterWidgetProps {
  style: string;
  data: TargetMeterWidgetData;
}

const STATUS_META: Record<
  TargetMeterWidgetData["status"],
  { labelEn: string; labelVi: string; color: string; pillClass: string }
> = {
  ON_TRACK: {
    labelEn: "On Track",
    labelVi: "Đúng tiến độ",
    color: "#10b981",
    pillClass: "bg-emerald-50 text-emerald-700",
  },
  AT_RISK: {
    labelEn: "At Risk",
    labelVi: "Có rủi ro",
    color: "#f59e0b",
    pillClass: "bg-amber-50 text-amber-800",
  },
  BEHIND: {
    labelEn: "Behind Target",
    labelVi: "Chậm tiến độ",
    color: "#ef4444",
    pillClass: "bg-red-50 text-red-700",
  },
};

export function TargetMeterWidget({ style, data }: TargetMeterWidgetProps) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;
  const clampedPct = Math.max(0, Math.min(100, data.percentage));
  const meta = STATUS_META[data.status];
  const statusLabel = tr(meta.labelEn, meta.labelVi);

  if (style === "TRAFFIC_LIGHT") {
    return (
      <div className="flex flex-col justify-between gap-4 pt-1">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-3xl font-semibold text-slate-900 tabular-nums">
              {data.percentage}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {formatMetricValue(data.actual, data.unit, true, currency, locale)}{" "}
              {tr("of", "trên")}{" "}
              {formatMetricValue(data.target, data.unit, true, currency, locale)}
            </p>
          </div>

          <div
            aria-label={`${tr("Target status", "Trạng thái mục tiêu")}: ${statusLabel}`}
            className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2"
          >
            <span
              className="h-3.5 w-3.5 rounded-full"
              style={{
                backgroundColor: "#ef4444",
                opacity: data.status === "BEHIND" ? 1 : 0.2,
              }}
            />
            <span
              className="h-3.5 w-3.5 rounded-full"
              style={{
                backgroundColor: "#f59e0b",
                opacity: data.status === "AT_RISK" ? 1 : 0.2,
              }}
            />
            <span
              className="h-3.5 w-3.5 rounded-full"
              style={{
                backgroundColor: "#10b981",
                opacity: data.status === "ON_TRACK" ? 1 : 0.2,
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className={`rounded-full px-2.5 py-0.5 font-medium ${meta.pillClass}`}>
            {statusLabel}
          </span>
          <span className="text-slate-500 tabular-nums">
            {tr("Remaining", "Còn lại")}:{" "}
            {formatMetricValue(data.remaining, data.unit, true, currency, locale)}
          </span>
        </div>
      </div>
    );
  }

  if (style === "BAR") {
    return (
      <div className="space-y-4 pt-2">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-3xl font-semibold text-slate-900 tabular-nums">
              {formatMetricValue(data.actual, data.unit, true, currency, locale)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {tr("Target", "Mục tiêu")}:{" "}
              {formatMetricValue(data.target, data.unit, true, currency, locale)}
            </p>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${meta.pillClass}`}>
            {data.percentage}% · {statusLabel}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="h-4 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-[width] duration-300 ease-out"
              style={{
                width: `${clampedPct}%`,
                backgroundColor: meta.color,
              }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
            <span>0%</span>
            <span>50%</span>
            <span>80%</span>
            <span>100%</span>
          </div>
        </div>

        <p className="text-xs text-slate-500 tabular-nums">
          {tr("Remaining to goal", "Còn lại để đạt mục tiêu")}:{" "}
          {formatMetricValue(data.remaining, data.unit, true, currency, locale)}
        </p>
      </div>
    );
  }

  const r = 74;
  const halfCircumference = Math.PI * r;
  const filled = (clampedPct / 100) * halfCircumference;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex w-full max-w-60 flex-col items-center">
        <svg
          viewBox="0 0 180 105"
          role="img"
          aria-label={
            locale === "vi"
              ? `Biểu đồ mục tiêu đạt ${data.percentage}%`
              : `Target gauge at ${data.percentage}%`
          }
          className="w-full"
        >
          <path
            d="M 16 92 A 74 74 0 0 1 164 92"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 16 92 A 74 74 0 0 1 164 92"
            fill="none"
            stroke={meta.color}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${halfCircumference}`}
          />
        </svg>

        <div className="-mt-11 text-center">
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">
            {data.percentage}%
          </p>
          <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.pillClass}`}>
            {statusLabel}
          </span>
        </div>
      </div>

      <dl className="grid w-full grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center text-xs">
        <div>
          <dt className="text-slate-500">{tr("Actual", "Thực tế")}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
            {formatMetricValue(data.actual, data.unit, true, currency, locale)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">{tr("Target", "Mục tiêu")}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
            {formatMetricValue(data.target, data.unit, true, currency, locale)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">{tr("Remaining", "Còn lại")}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
            {formatMetricValue(data.remaining, data.unit, true, currency, locale)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
