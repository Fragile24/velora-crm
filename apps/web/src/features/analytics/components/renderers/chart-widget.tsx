"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { CHART_COLORS, formatMetricValue } from "../../analytics.format";
import type { ChartWidgetData } from "../../analytics.types";

interface ChartWidgetProps {
  style: string;
  data: ChartWidgetData;
}

export function ChartWidget({ style, data }: ChartWidgetProps) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (data.series.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        {tr(
          "No data matches the current dashboard filters.",
          "Không có dữ liệu khớp với bộ lọc hiện tại.",
        )}
      </p>
    );
  }

  if (style === "DONUT" || style === "PIE") {
    return (
      <DonutPieChart
        data={data}
        isDonut={style === "DONUT"}
        activeIndex={activeIndex}
        onHover={setActiveIndex}
      />
    );
  }

  if (style === "HORIZONTAL_BAR") {
    const maxVal = Math.max(
      1,
      ...data.series.map((s) => Math.max(0, s.value)),
    );
    return (
      <div className="space-y-3">
        {data.series.map((item, idx) => {
          const safeVal = Math.max(0, item.value);
          const pct =
            safeVal > 0 ? Math.max(4, Math.round((safeVal / maxVal) * 100)) : 0;
          const isActive = activeIndex === idx;
          return (
            <div
              key={item.key}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              className="space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-medium text-slate-800">
                  {item.label}
                </span>
                <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                  {formatMetricValue(item.value, data.unit, true, currency, locale)}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-[width,opacity] duration-200 ease-out"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                    opacity: activeIndex === null || isActive ? 1 : 0.45,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (style === "LINE") {
    return (
      <LineChartView
        data={data}
        activeIndex={activeIndex}
        onHover={setActiveIndex}
      />
    );
  }

  return (
    <VerticalBarChart
      data={data}
      activeIndex={activeIndex}
      onHover={setActiveIndex}
    />
  );
}

function VerticalBarChart({
  data,
  activeIndex,
  onHover,
}: {
  data: ChartWidgetData;
  activeIndex: number | null;
  onHover: (idx: number | null) => void;
}) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;
  const maxVal = Math.max(1, ...data.series.map((s) => Math.max(0, s.value)));
  const activeItem = activeIndex !== null ? data.series[activeIndex] : null;

  return (
    <div className="space-y-3">
      <div className="flex h-6 items-center justify-between text-xs text-slate-500">
        <span>
          {activeItem
            ? `${activeItem.label}: ${formatMetricValue(activeItem.value, data.unit, false, currency, locale)} (${activeItem.count} ${tr("records", "bản ghi")})`
            : `${tr("Total", "Tổng")}: ${formatMetricValue(data.total, data.unit, true, currency, locale)}`}
        </span>
      </div>

      <div
        role="img"
        aria-label={
          locale === "vi"
            ? `Biểu đồ cột hiển thị ${data.series.length} danh mục`
            : `Bar chart showing ${data.series.length} categories`
        }
        className="flex h-52 items-end gap-2.5 pt-4"
      >
        {data.series.map((item, idx) => {
          const safeVal = Math.max(0, item.value);
          const heightPct =
            safeVal > 0 ? Math.max(6, Math.round((safeVal / maxVal) * 100)) : 0;
          const isActive = activeIndex === idx;
          return (
            <button
              key={item.key}
              type="button"
              onMouseEnter={() => onHover(idx)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(idx)}
              onBlur={() => onHover(null)}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2 bg-transparent p-0 focus-visible:outline-none"
            >
              <span className="text-[11px] font-medium text-slate-600 tabular-nums">
                {formatMetricValue(item.value, data.unit, true, currency, locale)}
              </span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className="w-full rounded-t-md transition-[height,opacity] duration-200 ease-out"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                    opacity: activeIndex === null || isActive ? 1 : 0.45,
                  }}
                />
              </div>
              <span className="w-full truncate text-center text-[11px] text-slate-500">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LineChartView({
  data,
  activeIndex,
  onHover,
}: {
  data: ChartWidgetData;
  activeIndex: number | null;
  onHover: (idx: number | null) => void;
}) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;
  const width = 460;
  const height = 190;
  const padX = 24;
  const padY = 20;
  const maxVal = Math.max(1, ...data.series.map((s) => s.value));

  const coords = data.series.map((item, idx) => {
    const x =
      data.series.length === 1
        ? width / 2
        : padX + (idx / (data.series.length - 1)) * (width - padX * 2);
    const y =
      height - padY - (item.value / maxVal) * (height - padY * 2);
    return { ...item, x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x} ${pt.y}`)
    .join(" ");
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`
      : "";

  const activeItem = activeIndex !== null ? coords[activeIndex] : null;

  return (
    <div className="space-y-2">
      <div className="flex h-6 items-center justify-between text-xs text-slate-500">
        <span>
          {activeItem
            ? `${activeItem.label}: ${formatMetricValue(activeItem.value, data.unit, false, currency, locale)}`
            : `${tr("Total", "Tổng")}: ${formatMetricValue(data.total, data.unit, true, currency, locale)}`}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={tr("Trend line chart", "Biểu đồ đường xu hướng")}
        className="h-48 w-full overflow-visible"
      >
        {[0.25, 0.5, 0.75, 1].map((tick) => {
          const y = height - padY - tick * (height - padY * 2);
          return (
            <line
              key={tick}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeDasharray="3 4"
            />
          );
        })}

        {areaPath ? (
          <path d={areaPath} fill="#3b82f6" fillOpacity="0.14" />
        ) : null}

        {linePath ? (
          <path
            d={linePath}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {coords.map((pt, idx) => (
          <g
            key={pt.key}
            onMouseEnter={() => onHover(idx)}
            onMouseLeave={() => onHover(null)}
            className="cursor-pointer"
          >
            <circle
              cx={pt.x}
              cy={pt.y}
              r={activeIndex === idx ? 6 : 4}
              fill="#3b82f6"
              stroke="var(--surface-card)"
              strokeWidth="2"
            />
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
        {coords.map((pt) => (
          <span key={pt.key} className="truncate">
            {pt.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function DonutPieChart({
  data,
  isDonut,
  activeIndex,
  onHover,
}: {
  data: ChartWidgetData;
  isDonut: boolean;
  activeIndex: number | null;
  onHover: (idx: number | null) => void;
}) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;
  const radius = 64;
  const strokeWidth = isDonut ? 22 : 64;
  const effectiveR = isDonut ? radius : radius / 2;
  const circumference = 2 * Math.PI * effectiveR;
  const total = Math.max(1, data.total);

  const segments = data.series.reduce<
    {
      key: string;
      label: string;
      value: number;
      count: number;
      idx: number;
      color: string;
      dashArray: string;
      dashOffset: number;
      percent: number;
      endFraction: number;
    }[]
  >((acc, item, idx) => {
    const startFraction = idx === 0 ? 0 : acc[idx - 1].endFraction;
    const fraction = item.value / total;
    const dashLength = fraction * circumference;
    const dashOffset = -startFraction * circumference;
    acc.push({
      ...item,
      idx,
      color: CHART_COLORS[idx % CHART_COLORS.length],
      dashArray: `${dashLength} ${circumference}`,
      dashOffset,
      percent: Math.round(fraction * 100),
      endFraction: startFraction + fraction,
    });
    return acc;
  }, []);

  const activeSeg = activeIndex !== null ? segments[activeIndex] : null;

  return (
    <div className="analytics-donut-layout">
      <div className="relative flex h-42 w-42 items-center justify-center">
        <svg
          viewBox="0 0 168 168"
          role="img"
          aria-label={
            isDonut
              ? tr("Donut chart", "Biểu đồ vòng")
              : tr("Pie chart", "Biểu đồ tròn")
          }
          className="h-42 w-42 -rotate-90"
        >
          <circle
            cx="84"
            cy="84"
            r={effectiveR}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.key}
              cx="84"
              cy="84"
              r={effectiveR}
              fill="none"
              stroke={seg.color}
              strokeWidth={activeIndex === seg.idx ? strokeWidth + 3 : strokeWidth}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              opacity={activeIndex === null || activeIndex === seg.idx ? 1 : 0.4}
              onMouseEnter={() => onHover(seg.idx)}
              onMouseLeave={() => onHover(null)}
              className="cursor-pointer transition-[opacity,stroke-width] duration-150"
            />
          ))}
        </svg>

        {isDonut ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <span className="text-lg font-semibold text-slate-900 tabular-nums">
              {activeSeg
                ? formatMetricValue(activeSeg.value, data.unit, true, currency, locale)
                : formatMetricValue(data.total, data.unit, true, currency, locale)}
            </span>
            <span className="max-w-24 truncate text-[11px] text-slate-500">
              {activeSeg ? activeSeg.label : tr("Total", "Tổng")}
            </span>
          </div>
        ) : null}
      </div>

      <ul className="w-full space-y-2">
        {segments.map((seg) => (
          <li key={seg.key}>
            <button
              type="button"
              onMouseEnter={() => onHover(seg.idx)}
              onMouseLeave={() => onHover(null)}
              className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs transition-colors ${
                activeIndex === seg.idx ? "bg-slate-100" : "hover:bg-slate-50"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate font-medium text-slate-700">
                  {seg.label}
                </span>
              </span>
              <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                {formatMetricValue(seg.value, data.unit, true, currency, locale)}{" "}
                <span className="font-normal text-slate-500">
                  ({seg.percent}%)
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
