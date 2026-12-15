"use client";

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { colSpanToGridClass } from "../analytics.format";
import type {
  AnalyticsModule,
  AnalyticsWidgetRecord,
} from "../analytics.types";
import { ChartWidget } from "./renderers/chart-widget";
import { CohortWidget, QuadrantWidget } from "./renderers/cohort-quadrant-widget";
import { ComparatorWidget } from "./renderers/comparator-widget";
import { FunnelWidget } from "./renderers/funnel-widget";
import { KpiWidget } from "./renderers/kpi-widget";
import { TargetMeterWidget } from "./renderers/target-meter-widget";

interface WidgetCardProps {
  widget: AnalyticsWidgetRecord;
  canManage: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onEdit: (widget: AnalyticsWidgetRecord) => void;
  onResize: (widget: AnalyticsWidgetRecord, colSpan: number) => void;
  onMove: (widget: AnalyticsWidgetRecord, direction: -1 | 1) => void;
  onDelete: (widget: AnalyticsWidgetRecord) => void;
}

const WIDTH_OPTIONS = [
  { span: 3, en: "Quarter width (3/12)", vi: "Một phần tư chiều rộng (3/12)" },
  { span: 4, en: "One-third width (4/12)", vi: "Một phần ba chiều rộng (4/12)" },
  { span: 5, en: "5 columns (5/12)", vi: "5 cột (5/12)" },
  { span: 6, en: "Half width (6/12)", vi: "Nửa chiều rộng (6/12)" },
  { span: 7, en: "7 columns (7/12)", vi: "7 cột (7/12)" },
  { span: 8, en: "Two-thirds width (8/12)", vi: "Hai phần ba chiều rộng (8/12)" },
  { span: 12, en: "Full width (12/12)", vi: "Toàn chiều rộng (12/12)" },
] as const;

const MODULE_LABELS: Record<AnalyticsModule, { en: string; vi: string }> = {
  LEADS: { en: "Leads", vi: "Khách hàng tiềm năng" },
  DEALS: { en: "Deals", vi: "Cơ hội" },
  CONTACTS: { en: "Contacts", vi: "Liên hệ" },
  ACCOUNTS: { en: "Accounts", vi: "Công ty" },
  ACTIVITIES: { en: "Activities", vi: "Hoạt động" },
  CAMPAIGNS: { en: "Campaigns", vi: "Chiến dịch" },
};

export function WidgetCard({
  widget,
  canManage,
  canMoveLeft,
  canMoveRight,
  onEdit,
  onResize,
  onMove,
  onDelete,
}: WidgetCardProps) {
  const { tr, locale } = useI18n();
  const moduleLabel = MODULE_LABELS[widget.module];

  return (
    <article
      className={`analytics-widget-card crm-surface-enter flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 ${colSpanToGridClass(widget.colSpan)}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-slate-900">
              {widget.title}
            </h3>
            <span className="text-[11px] text-slate-500">
              {tr(moduleLabel.en, moduleLabel.vi)}
            </span>
          </div>
          {widget.subtitle ? (
            <p className="mt-0.5 text-xs text-slate-500">{widget.subtitle}</p>
          ) : null}
        </div>

        {canManage ? (
          <Menu>
            <MenuTrigger
              aria-label={
                locale === "vi"
                  ? `Thao tác cho thành phần ${widget.title}`
                  : `Component actions for ${widget.title}`
              }
              className="no-print inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <MoreHorizontalIcon className="h-4 w-4" aria-hidden="true" />
            </MenuTrigger>
            <MenuContent
              align="end"
              sideOffset={4}
              className="min-w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
            >
              <MenuItem
                onSelect={() => onEdit(widget)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-slate-700 data-highlighted:bg-slate-100"
              >
                <PencilIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {tr("Edit Component", "Chỉnh sửa thành phần")}
              </MenuItem>
              {canMoveLeft ? (
                <MenuItem
                  onSelect={() => onMove(widget, -1)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-slate-700 data-highlighted:bg-slate-100"
                >
                  <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tr("Move Earlier", "Chuyển lên trước")}
                </MenuItem>
              ) : null}
              {canMoveRight ? (
                <MenuItem
                  onSelect={() => onMove(widget, 1)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-slate-700 data-highlighted:bg-slate-100"
                >
                  <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tr("Move Later", "Chuyển ra sau")}
                </MenuItem>
              ) : null}

              <MenuSeparator className="my-1 h-px bg-slate-200" />
              {WIDTH_OPTIONS.map((opt) => (
                <MenuItem
                  key={opt.span}
                  onSelect={() => onResize(widget, opt.span)}
                  className={`flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs data-highlighted:bg-slate-100 ${
                    widget.colSpan === opt.span
                      ? "font-semibold text-slate-900"
                      : "text-slate-600"
                  }`}
                >
                  <span>{tr(opt.en, opt.vi)}</span>
                  {widget.colSpan === opt.span ? <span>•</span> : null}
                </MenuItem>
              ))}

              <MenuSeparator className="my-1 h-px bg-slate-200" />
              <MenuItem
                onSelect={() => onDelete(widget)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-red-600 data-highlighted:bg-red-50"
              >
                <Trash2Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tr("Remove Component", "Xóa thành phần")}
              </MenuItem>
            </MenuContent>
          </Menu>
        ) : null}
      </header>

      <div className="min-w-0 flex-1">{renderWidgetBody(widget)}</div>
    </article>
  );
}

function renderWidgetBody(widget: AnalyticsWidgetRecord) {
  const { data, style } = widget;
  switch (data.kind) {
    case "KPI":
      return <KpiWidget style={style} data={data} />;
    case "CHART":
      return <ChartWidget style={style} data={data} />;
    case "TARGET_METER":
      return <TargetMeterWidget style={style} data={data} />;
    case "FUNNEL":
      return <FunnelWidget data={data} />;
    case "COMPARATOR":
      return <ComparatorWidget style={style} data={data} />;
    case "COHORT":
      return <CohortWidget data={data} />;
    case "QUADRANT":
      return <QuadrantWidget data={data} />;
  }
}
