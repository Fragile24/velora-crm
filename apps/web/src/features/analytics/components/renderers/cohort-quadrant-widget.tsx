"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { CHART_COLORS, formatMetricValue } from "../../analytics.format";
import type { CohortWidgetData, QuadrantWidgetData } from "../../analytics.types";

export function CohortWidget({ data }: { data: CohortWidgetData }) {
  const { tr } = useI18n();

  if (data.rows.length === 0 || data.columns.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        {tr(
          "Not enough records to build a cohort matrix.",
          "Chưa đủ bản ghi để tạo bảng phân tích nhóm.",
        )}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-left text-xs">
        <thead>
          <tr className="text-slate-500">
            <th className="py-1.5 pr-2 font-medium">{tr("Cohort", "Nhóm")}</th>
            <th className="py-1.5 px-2 text-right font-medium">
              {tr("Total", "Tổng")}
            </th>
            {data.columns.map((col) => (
              <th
                key={col.key}
                className="py-1.5 px-2 text-center font-medium whitespace-nowrap"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.cohort}>
              <td className="py-1.5 pr-2 font-semibold text-slate-900 whitespace-nowrap">
                {row.cohort}
              </td>
              <td className="py-1.5 px-2 text-right font-medium text-slate-600 tabular-nums">
                {row.total}
              </td>
              {row.cells.map((cell) => {
                const alpha =
                  cell.count === 0
                    ? 0.04
                    : Math.min(0.82, 0.16 + (cell.percent / 100) * 0.66);
                return (
                  <td
                    key={cell.key}
                    className="rounded-md px-2 py-2 text-center font-medium tabular-nums"
                    style={{
                      backgroundColor: `rgba(59, 130, 246, ${alpha})`,
                      color:
                        cell.percent >= 55 ? "#ffffff" : "var(--text-primary)",
                    }}
                  >
                    {cell.count > 0 ? `${cell.count} (${cell.percent}%)` : "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const QUADRANT_LABELS: Record<
  QuadrantWidgetData["points"][number]["quadrant"],
  { en: string; vi: string }
> = {
  TOP_RIGHT: { en: "Star Performers", vi: "Hiệu suất nổi bật" },
  TOP_LEFT: { en: "High Efficiency", vi: "Hiệu quả cao" },
  BOTTOM_RIGHT: { en: "High Volume", vi: "Khối lượng lớn" },
  BOTTOM_LEFT: { en: "Needs Focus", vi: "Cần chú trọng" },
};

export function QuadrantWidget({ data }: { data: QuadrantWidgetData }) {
  const { tr, locale, currency: workspaceCurrency } = useI18n();
  const currency = data.currency ?? workspaceCurrency;
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  if (data.points.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        {tr(
          "No data points available for quadrant plotting.",
          "Không có điểm dữ liệu để vẽ biểu đồ bốn góc phần tư.",
        )}
      </p>
    );
  }

  const getQuadrantLabel = (
    quadrant: QuadrantWidgetData["points"][number]["quadrant"],
  ) => tr(QUADRANT_LABELS[quadrant].en, QUADRANT_LABELS[quadrant].vi);

  const width = 460;
  const height = 240;
  const padX = 36;
  const padY = 24;

  const maxX = Math.max(1, data.benchmarkX * 1.4, ...data.points.map((p) => p.x)) * 1.1;
  const maxY = Math.max(1, data.benchmarkY * 1.4, ...data.points.map((p) => p.y)) * 1.1;

  const mapX = (x: number) => padX + (x / maxX) * (width - padX * 2);
  const mapY = (y: number) => height - padY - (y / maxY) * (height - padY * 2);

  const bx = mapX(data.benchmarkX);
  const by = mapY(data.benchmarkY);
  const activePoint =
    data.points.find((point) => point.key === hoveredKey) ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {activePoint
            ? `${activePoint.label} · ${getQuadrantLabel(activePoint.quadrant)} (${data.xLabel}: ${formatMetricValue(activePoint.x, data.xUnit, true, currency, locale)}, ${data.yLabel}: ${formatMetricValue(activePoint.y, data.yUnit, true, currency, locale)})`
            : `${tr("Benchmarks", "Mức chuẩn")} — ${data.xLabel}: ${formatMetricValue(data.benchmarkX, data.xUnit, true, currency, locale)} · ${data.yLabel}: ${formatMetricValue(data.benchmarkY, data.yUnit, true, currency, locale)}`}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={
          locale === "vi"
            ? `Biểu đồ bốn góc phần tư so sánh ${data.xLabel} và ${data.yLabel}`
            : `Quadrant chart comparing ${data.xLabel} and ${data.yLabel}`
        }
        className="h-56 w-full rounded-lg bg-slate-50"
      >
        {/* Top-right star zone */}
        <rect
          x={bx}
          y={padY}
          width={Math.max(0, width - padX - bx)}
          height={Math.max(0, by - padY)}
          fill="#10b981"
          fillOpacity="0.08"
        />

        {/* Benchmark crosshairs */}
        <line
          x1={bx}
          x2={bx}
          y1={padY}
          y2={height - padY}
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <line
          x1={padX}
          x2={width - padX}
          y1={by}
          y2={by}
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />

        <text
          x={width - padX - 4}
          y={padY + 13}
          textAnchor="end"
          fontSize="10"
          fill="currentColor"
          opacity="0.55"
        >
          {getQuadrantLabel("TOP_RIGHT")}
        </text>
        <text
          x={padX + 4}
          y={padY + 13}
          textAnchor="start"
          fontSize="10"
          fill="currentColor"
          opacity="0.55"
        >
          {getQuadrantLabel("TOP_LEFT")}
        </text>
        <text
          x={width - padX - 4}
          y={height - padY - 6}
          textAnchor="end"
          fontSize="10"
          fill="currentColor"
          opacity="0.55"
        >
          {getQuadrantLabel("BOTTOM_RIGHT")}
        </text>
        <text
          x={padX + 4}
          y={height - padY - 6}
          textAnchor="start"
          fontSize="10"
          fill="currentColor"
          opacity="0.55"
        >
          {getQuadrantLabel("BOTTOM_LEFT")}
        </text>

        {data.points.map((point, idx) => {
          const cx = mapX(point.x);
          const cy = mapY(point.y);
          const color = CHART_COLORS[idx % CHART_COLORS.length];
          const isHovered = hoveredKey === point.key;
          return (
            <g
              key={point.key}
              onMouseEnter={() => setHoveredKey(point.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className="cursor-pointer"
            >
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 8 : 6}
                fill={color}
                stroke="var(--surface-card)"
                strokeWidth="2"
              />
              <text
                x={cx}
                y={cy - 10}
                textAnchor="middle"
                fontSize="10"
                fill="currentColor"
                opacity={isHovered ? 1 : 0.78}
              >
                {point.label.length > 14
                  ? `${point.label.slice(0, 13)}…`
                  : point.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>Y: {data.yLabel}</span>
        <span>X: {data.xLabel}</span>
      </div>
    </div>
  );
}
