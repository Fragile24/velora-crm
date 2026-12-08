"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import {
  BarChart3Icon,
  CheckIcon,
  ChevronDownIcon,
  Columns2Icon,
  FilterIcon,
  GaugeIcon,
  Grid2x2Icon,
  HashIcon,
  ScatterChartIcon,
  XIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import type {
  AggregationOp,
  AnalyticsCatalog,
  AnalyticsModule,
  AnalyticsWidgetRecord,
  AnalyticsWidgetType,
  CreateWidgetPayload,
} from "../analytics.types";

interface ComponentBuilderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalog: AnalyticsCatalog | null;
  editing?: AnalyticsWidgetRecord | null;
  onSubmit: (payload: CreateWidgetPayload) => Promise<void>;
}

const TYPE_ICONS: Record<AnalyticsWidgetType, typeof HashIcon> = {
  KPI: HashIcon,
  CHART: BarChart3Icon,
  TARGET_METER: GaugeIcon,
  FUNNEL: FilterIcon,
  COMPARATOR: Columns2Icon,
  COHORT: Grid2x2Icon,
  QUADRANT: ScatterChartIcon,
};

const WIDGET_TYPE_ORDER: AnalyticsWidgetType[] = [
  "KPI",
  "CHART",
  "TARGET_METER",
  "FUNNEL",
  "COMPARATOR",
  "COHORT",
  "QUADRANT",
];

const MODULE_ORDER: AnalyticsModule[] = [
  "DEALS",
  "LEADS",
  "ACTIVITIES",
  "CAMPAIGNS",
  "ACCOUNTS",
  "CONTACTS",
];

const AGGREGATION_OPTIONS: { value: AggregationOp; label: string }[] = [
  { value: "COUNT", label: "Count of records" },
  { value: "SUM", label: "Sum of measure" },
  { value: "AVG", label: "Average of measure" },
];

const COL_SPAN_OPTIONS = [
  { value: "3", label: "Quarter (3 / 12)" },
  { value: "4", label: "One-third (4 / 12)" },
  { value: "6", label: "Half (6 / 12)" },
  { value: "8", label: "Two-thirds (8 / 12)" },
  { value: "12", label: "Full width (12 / 12)" },
];

const SELECT_TRIGGER =
  "flex h-10 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900";
const SELECT_CONTENT =
  "max-h-60 min-w-52 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg";
const SELECT_ITEM =
  "flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100";

export function ComponentBuilderDialog({
  open,
  onOpenChange,
  catalog,
  editing,
  onSubmit,
}: ComponentBuilderDialogProps) {
  const [type, setType] = useState<AnalyticsWidgetType>(
    editing?.type ?? "CHART",
  );
  const [style, setStyle] = useState<string>(editing?.style ?? "BAR");
  const [module, setModule] = useState<AnalyticsModule>(
    editing?.module ?? "DEALS",
  );
  const [title, setTitle] = useState(editing?.title ?? "");
  const [subtitle, setSubtitle] = useState(editing?.subtitle ?? "");
  const [aggregation, setAggregation] = useState<AggregationOp>(
    editing?.config.aggregation ?? "SUM",
  );
  const [measureField, setMeasureField] = useState(
    editing?.config.measureField ?? "valueCents",
  );
  const [groupBy, setGroupBy] = useState(editing?.config.groupBy ?? "stage");
  const [targetValue, setTargetValue] = useState(
    String(editing?.config.targetValue ?? 500000),
  );
  const [colSpan, setColSpan] = useState(String(editing?.colSpan ?? 6));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const styleOptions = catalog?.widgetTypes[type]?.styles ?? [
    { value: style, label: style },
  ];
  const moduleMeta = catalog?.modules[module];
  const measureOptions = (moduleMeta?.measures ?? []).map((m) => ({
    value: m.field,
    label: m.label,
  }));
  const groupByOptions = (moduleMeta?.groupBy ?? []).map((g) => ({
    value: g.field,
    label: g.label,
  }));

  const handleTypeSelect = (nextType: AnalyticsWidgetType) => {
    setType(nextType);
    const defaultStyle = catalog?.widgetTypes[nextType]?.styles[0]?.value ?? "STANDARD";
    setStyle(defaultStyle);
    if (!editing) {
      setColSpan(nextType === "KPI" ? "3" : nextType === "COHORT" ? "12" : "6");
    }
  };

  const handleModuleSelect = (nextMod: AnalyticsModule) => {
    setModule(nextMod);
    const meta = catalog?.modules[nextMod];
    if (meta) {
      const firstMeasure = meta.measures[1] ?? meta.measures[0];
      if (firstMeasure) {
        setMeasureField(firstMeasure.field);
        setAggregation(firstMeasure.field === "id" ? "COUNT" : "SUM");
      }
      if (meta.groupBy[0]) {
        setGroupBy(meta.groupBy[0].field);
      }
    }
  };

  const selectedMeasureUnit =
    moduleMeta?.measures.find((m) => m.field === measureField)?.unit ?? "number";

  const showGroupBy =
    type === "CHART" ||
    type === "COMPARATOR" ||
    type === "COHORT" ||
    type === "QUADRANT" ||
    (type === "KPI" && style === "RANKING");

  const showAggregation =
    type === "KPI" || type === "CHART" || type === "TARGET_METER";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const unit =
        aggregation === "COUNT" || measureField === "id"
          ? "number"
          : selectedMeasureUnit;
      const numericTarget = Number(targetValue);

      await onSubmit({
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        type,
        style,
        module,
        colSpan: Number(colSpan),
        config: {
          ...editing?.config,
          aggregation,
          measureField,
          ...(showGroupBy ? { groupBy } : {}),
          ...(type === "TARGET_METER" && Number.isFinite(numericTarget)
            ? { targetValue: Math.max(1, numericTarget) }
            : {}),
          unit,
        },
      });
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save component",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 z-40 bg-slate-900/45" />
      <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[min(95vw,760px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <DialogTitle className="text-lg font-semibold text-slate-900">
              {editing ? "Edit Dashboard Component" : "Add Component"}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate-500">
              Choose a Zoho-style component type, visualization style, and live CRM data source.
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700">
              1. Component Type
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WIDGET_TYPE_ORDER.map((widgetType) => {
                const Icon = TYPE_ICONS[widgetType];
                const meta = catalog?.widgetTypes[widgetType];
                const checked = type === widgetType;
                return (
                  <label
                    key={widgetType}
                    className="analytics-choice-card flex cursor-pointer flex-col gap-1 rounded-lg p-3"
                  >
                    <input
                      type="radio"
                      name="widgetType"
                      value={widgetType}
                      checked={checked}
                      onChange={() => handleTypeSelect(widgetType)}
                      className="visually-hidden"
                    />
                    <span className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span className="flex items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {meta?.label ?? widgetType}
                      </span>
                      {checked ? (
                        <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : null}
                    </span>
                    <span className="line-clamp-2 text-[11px] leading-snug text-slate-500">
                      {meta?.description ?? ""}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="title">
              <FieldLabel className="text-sm font-medium text-slate-700">
                Component Title <span className="text-red-600">*</span>
              </FieldLabel>
              <Input
                required
                value={title}
                onValueChange={setTitle}
                placeholder="Deals by Stage"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
              />
            </Field>

            <Field name="subtitle">
              <FieldLabel className="text-sm font-medium text-slate-700">
                Subtitle
              </FieldLabel>
              <Input
                value={subtitle}
                onValueChange={setSubtitle}
                placeholder="Live distribution across active stages"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
              />
            </Field>

            <Field name="style">
              <FieldLabel className="text-sm font-medium text-slate-700">
                Display Style
              </FieldLabel>
              <Select
                items={styleOptions}
                value={style}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setStyle(next);
                }}
              >
                <SelectTrigger className={SELECT_TRIGGER}>
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT}>
                  {styleOptions.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className={SELECT_ITEM}
                    >
                      {opt.label}
                      <SelectItemIndicator>
                        <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field name="module">
              <FieldLabel className="text-sm font-medium text-slate-700">
                Data Source Module
              </FieldLabel>
              <Select
                items={MODULE_ORDER.map((m) => ({
                  value: m,
                  label: catalog?.modules[m]?.label ?? m,
                }))}
                value={module}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) {
                    handleModuleSelect(next as AnalyticsModule);
                  }
                }}
              >
                <SelectTrigger className={SELECT_TRIGGER}>
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT}>
                  {MODULE_ORDER.map((m) => (
                    <SelectItem key={m} value={m} className={SELECT_ITEM}>
                      {catalog?.modules[m]?.label ?? m}
                      <SelectItemIndicator>
                        <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            {showAggregation ? (
              <Field name="aggregation">
                <FieldLabel className="text-sm font-medium text-slate-700">
                  Aggregation
                </FieldLabel>
                <Select
                  items={AGGREGATION_OPTIONS}
                  value={aggregation}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) {
                      setAggregation(next as AggregationOp);
                    }
                  }}
                >
                  <SelectTrigger className={SELECT_TRIGGER}>
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className={SELECT_CONTENT}>
                    {AGGREGATION_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className={SELECT_ITEM}
                      >
                        {opt.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : null}

            {measureOptions.length > 0 ? (
              <Field name="measureField">
                <FieldLabel className="text-sm font-medium text-slate-700">
                  Measure Field
                </FieldLabel>
                <Select
                  items={measureOptions}
                  value={measureField}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) setMeasureField(next);
                  }}
                >
                  <SelectTrigger className={SELECT_TRIGGER}>
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className={SELECT_CONTENT}>
                    {measureOptions.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className={SELECT_ITEM}
                      >
                        {opt.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : null}

            {showGroupBy && groupByOptions.length > 0 ? (
              <Field name="groupBy">
                <FieldLabel className="text-sm font-medium text-slate-700">
                  Group By
                </FieldLabel>
                <Select
                  items={groupByOptions}
                  value={groupBy}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) setGroupBy(next);
                  }}
                >
                  <SelectTrigger className={SELECT_TRIGGER}>
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className={SELECT_CONTENT}>
                    {groupByOptions.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className={SELECT_ITEM}
                      >
                        {opt.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : null}

            {type === "TARGET_METER" ? (
              <Field name="targetValue">
                <FieldLabel className="text-sm font-medium text-slate-700">
                  Target Goal Value
                </FieldLabel>
                <Input
                  type="number"
                  min={1}
                  value={targetValue}
                  onValueChange={setTargetValue}
                  placeholder="500000"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
                />
              </Field>
            ) : null}

            <Field name="colSpan">
              <FieldLabel className="text-sm font-medium text-slate-700">
                Card Width
              </FieldLabel>
              <Select
                items={COL_SPAN_OPTIONS}
                value={colSpan}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setColSpan(next);
                }}
              >
                <SelectTrigger className={SELECT_TRIGGER}>
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT}>
                  {COL_SPAN_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className={SELECT_ITEM}
                    >
                      {opt.label}
                      <SelectItemIndicator>
                        <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <DialogClose
              type="button"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting || !title.trim()}
              className="inline-flex h-10 items-center rounded-lg bg-blue-700 px-5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting
                ? "Saving…"
                : editing
                  ? "Update Component"
                  : "Add Component"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
