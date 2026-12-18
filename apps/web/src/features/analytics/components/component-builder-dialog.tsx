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
import { useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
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

const AGGREGATION_OPTIONS: {
  value: AggregationOp;
  labelEn: string;
  labelVi: string;
}[] = [
  { value: "COUNT", labelEn: "Count of records", labelVi: "Đếm số bản ghi" },
  { value: "SUM", labelEn: "Sum of measure", labelVi: "Tổng giá trị chỉ số" },
  { value: "AVG", labelEn: "Average of measure", labelVi: "Trung bình chỉ số" },
];

const COL_SPAN_OPTIONS = [
  { value: "3", labelEn: "Quarter (3 / 12)", labelVi: "Một phần tư (3 / 12)" },
  { value: "4", labelEn: "One-third (4 / 12)", labelVi: "Một phần ba (4 / 12)" },
  { value: "5", labelEn: "Five columns (5 / 12)", labelVi: "Năm cột (5 / 12)" },
  { value: "6", labelEn: "Half (6 / 12)", labelVi: "Một nửa (6 / 12)" },
  { value: "7", labelEn: "Seven columns (7 / 12)", labelVi: "Bảy cột (7 / 12)" },
  { value: "8", labelEn: "Two-thirds (8 / 12)", labelVi: "Hai phần ba (8 / 12)" },
  { value: "12", labelEn: "Full width (12 / 12)", labelVi: "Toàn chiều rộng (12 / 12)" },
];

const WIDGET_TYPE_VI: Record<
  AnalyticsWidgetType,
  { label: string; description: string }
> = {
  KPI: {
    label: "KPI",
    description:
      "Chỉ số chính đơn lẻ, mức tăng trưởng, thẻ điểm hoặc bảng xếp hạng.",
  },
  CHART: {
    label: "Biểu đồ",
    description:
      "Hiển thị dạng cột, thanh ngang, đường xu hướng, biểu đồ vòng hoặc tròn.",
  },
  TARGET_METER: {
    label: "Thước đo mục tiêu",
    description:
      "Theo dõi doanh thu, cơ hội hoặc hoạt động thực tế so với chỉ tiêu.",
  },
  FUNNEL: {
    label: "Phễu",
    description:
      "Trực quan hóa tỷ lệ chuyển đổi qua từng giai đoạn và điểm rơi quy trình.",
  },
  COMPARATOR: {
    label: "So sánh",
    description:
      "Đối chiếu song song hai chỉ số hiệu suất theo nhân viên hoặc phân khúc.",
  },
  COHORT: {
    label: "Nhóm (Cohort)",
    description:
      "Đánh giá tiến triển theo tháng của nhóm bản ghi qua các trạng thái hoặc giai đoạn.",
  },
  QUADRANT: {
    label: "Bốn góc phần tư",
    description:
      "Đối chiếu hai chỉ số với mốc chuẩn X/Y trên bốn góc phần tư.",
  },
};

const STYLE_LABELS_VI: Record<string, string> = {
  "KPI:STANDARD": "Tiêu chuẩn",
  "KPI:GROWTH": "Chỉ số tăng trưởng",
  "KPI:SCORECARD": "Thẻ điểm",
  "KPI:RANKING": "Bảng xếp hạng",
  "CHART:BAR": "Biểu đồ cột",
  "CHART:HORIZONTAL_BAR": "Biểu đồ thanh ngang",
  "CHART:LINE": "Đường xu hướng",
  "CHART:DONUT": "Biểu đồ vòng",
  "CHART:PIE": "Biểu đồ tròn",
  "TARGET_METER:DIAL_GAUGE": "Đồng hồ đo",
  "TARGET_METER:BAR": "Thanh tiến độ",
  "TARGET_METER:TRAFFIC_LIGHT": "Đèn tín hiệu",
  "FUNNEL:STANDARD": "Phễu quy trình",
  "COMPARATOR:PAIRED_BAR": "Cột đôi",
  "COMPARATOR:TABLE": "Bảng so sánh",
  "COHORT:HEATMAP": "Bản đồ nhiệt nhóm",
  "QUADRANT:SCATTER": "Phân tán 4 góc phần tư",
};

const MODULE_LABELS_VI: Record<AnalyticsModule, string> = {
  LEADS: "Khách hàng tiềm năng",
  DEALS: "Cơ hội",
  CONTACTS: "Liên hệ",
  ACCOUNTS: "Công ty",
  ACTIVITIES: "Hoạt động",
  CAMPAIGNS: "Chiến dịch",
};

const MEASURE_LABELS_VI: Record<string, string> = {
  "LEADS:id": "Số khách hàng tiềm năng",
  "LEADS:annualRevenue": "Doanh thu hằng năm",
  "LEADS:noOfEmployees": "Số nhân viên",
  "DEALS:id": "Số cơ hội",
  "DEALS:valueCents": "Giá trị cơ hội",
  "CONTACTS:id": "Số liên hệ",
  "ACCOUNTS:id": "Số công ty",
  "ACCOUNTS:annualRevenue": "Doanh thu hằng năm",
  "ACCOUNTS:noOfEmployees": "Số nhân viên",
  "ACTIVITIES:id": "Số hoạt động",
  "ACTIVITIES:durationMinutes": "Thời lượng cuộc gọi (phút)",
  "CAMPAIGNS:id": "Số chiến dịch",
  "CAMPAIGNS:budget": "Ngân sách",
  "CAMPAIGNS:expectedRevenue": "Doanh thu kỳ vọng",
};

const GROUP_BY_LABELS_VI: Record<string, string> = {
  "LEADS:leadStatus": "Trạng thái khách hàng tiềm năng",
  "LEADS:leadSource": "Nguồn khách hàng tiềm năng",
  "LEADS:rating": "Đánh giá khách hàng tiềm năng",
  "LEADS:industry": "Ngành nghề",
  "LEADS:owner": "Người phụ trách",
  "LEADS:createdMonth": "Tháng tạo",
  "DEALS:stage": "Giai đoạn cơ hội",
  "DEALS:owner": "Người phụ trách",
  "DEALS:currency": "Tiền tệ",
  "DEALS:createdMonth": "Tháng tạo",
  "DEALS:closeMonth": "Tháng chốt dự kiến",
  "CONTACTS:status": "Trạng thái liên hệ",
  "CONTACTS:department": "Phòng ban",
  "CONTACTS:owner": "Người phụ trách",
  "CONTACTS:createdMonth": "Tháng tạo",
  "ACCOUNTS:type": "Loại công ty",
  "ACCOUNTS:industry": "Ngành nghề",
  "ACCOUNTS:owner": "Người phụ trách",
  "ACCOUNTS:createdMonth": "Tháng tạo",
  "ACTIVITIES:type": "Loại hoạt động",
  "ACTIVITIES:status": "Trạng thái hoạt động",
  "ACTIVITIES:priority": "Mức độ ưu tiên",
  "ACTIVITIES:owner": "Người được giao",
  "ACTIVITIES:createdMonth": "Tháng tạo",
  "CAMPAIGNS:type": "Loại chiến dịch",
  "CAMPAIGNS:status": "Trạng thái chiến dịch",
  "CAMPAIGNS:owner": "Người phụ trách",
  "CAMPAIGNS:createdMonth": "Tháng tạo",
};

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
  const { tr, locale } = useI18n();
  const initialModule = editing?.module ?? "DEALS";
  const initialModuleMeta = catalog?.modules[initialModule];
  const initialMeasure =
    initialModuleMeta?.measures[1]?.field ??
    initialModuleMeta?.measures[0]?.field ??
    "id";
  const initialGroupBy = initialModuleMeta?.groupBy[0]?.field ?? "";
  const [type, setType] = useState<AnalyticsWidgetType>(
    editing?.type ?? "CHART",
  );
  const [style, setStyle] = useState<string>(editing?.style ?? "BAR");
  const [module, setModule] = useState<AnalyticsModule>(initialModule);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [subtitle, setSubtitle] = useState(editing?.subtitle ?? "");
  const [aggregation, setAggregation] = useState<AggregationOp>(
    editing?.config.aggregation ??
      (initialMeasure === "id" ? "COUNT" : "SUM"),
  );
  const [measureField, setMeasureField] = useState(
    editing?.config.measureField ?? initialMeasure,
  );
  const [groupBy, setGroupBy] = useState(
    editing?.config.groupBy ?? initialGroupBy,
  );
  const [targetValue, setTargetValue] = useState(
    String(editing?.config.targetValue ?? 500000),
  );
  const [colSpan, setColSpan] = useState(String(editing?.colSpan ?? 6));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const styleOptions = useMemo(() => {
    const raw = catalog?.widgetTypes[type]?.styles ?? [
      { value: style, label: style },
    ];
    return raw.map((opt) => ({
      value: opt.value,
      label:
        locale === "vi"
          ? (STYLE_LABELS_VI[`${type}:${opt.value}`] ?? opt.label)
          : opt.label,
    }));
  }, [catalog, locale, style, type]);

  const moduleMeta = catalog?.modules[module];
  const moduleOptions = useMemo(
    () =>
      MODULE_ORDER.filter((m) => !catalog || Boolean(catalog.modules[m])).map(
        (m) => ({
          value: m,
          label:
            locale === "vi"
              ? MODULE_LABELS_VI[m]
              : (catalog?.modules[m]?.label ?? m),
        }),
      ),
    [catalog, locale],
  );
  const measureOptions = useMemo(
    () =>
      (moduleMeta?.measures ?? []).map((m) => ({
        value: m.field,
        label:
          locale === "vi"
            ? (MEASURE_LABELS_VI[`${module}:${m.field}`] ?? m.label)
            : m.label,
      })),
    [locale, module, moduleMeta],
  );
  const groupByOptions = useMemo(
    () =>
      (moduleMeta?.groupBy ?? []).map((g) => ({
        value: g.field,
        label:
          locale === "vi"
            ? (GROUP_BY_LABELS_VI[`${module}:${g.field}`] ?? g.label)
            : g.label,
      })),
    [locale, module, moduleMeta],
  );
  const aggregationOptions = useMemo(
    () =>
      AGGREGATION_OPTIONS.map((opt) => ({
        value: opt.value,
        label: tr(opt.labelEn, opt.labelVi),
      })),
    [tr],
  );
  const colSpanOptions = useMemo(
    () =>
      COL_SPAN_OPTIONS.map((opt) => ({
        value: opt.value,
        label: tr(opt.labelEn, opt.labelVi),
      })),
    [tr],
  );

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
          ...(editing && editing.module === module ? editing.config : {}),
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
        err instanceof Error
          ? err.message
          : tr("Failed to save component", "Không thể lưu thành phần"),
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
              {editing
                ? tr("Edit Dashboard Component", "Chỉnh sửa thành phần bảng điều khiển")
                : tr("Add Component", "Thêm thành phần")}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate-500">
              {tr(
                "Choose a component type, visualization style, and data source.",
                "Chọn loại thành phần, kiểu hiển thị và nguồn dữ liệu.",
              )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr("Close dialog", "Đóng hộp thoại")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700">
              {tr("Component Type", "Loại thành phần")}
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WIDGET_TYPE_ORDER.map((widgetType) => {
                const Icon = TYPE_ICONS[widgetType];
                const meta = catalog?.widgetTypes[widgetType];
                const viMeta = WIDGET_TYPE_VI[widgetType];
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
                        {locale === "vi"
                          ? viMeta.label
                          : (meta?.label ?? widgetType)}
                      </span>
                      {checked ? (
                        <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : null}
                    </span>
                    <span className="line-clamp-2 text-[11px] leading-snug text-slate-500">
                      {locale === "vi"
                        ? viMeta.description
                        : (meta?.description ?? "")}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="title">
              <FieldLabel className="text-sm font-medium text-slate-700">
                {tr("Component Title", "Tiêu đề thành phần")}{" "}
                <span className="text-red-600">*</span>
              </FieldLabel>
              <Input
                required
                value={title}
                onValueChange={setTitle}
                placeholder={tr("Deals by Stage", "Cơ hội theo giai đoạn")}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
              />
            </Field>

            <Field name="subtitle">
              <FieldLabel className="text-sm font-medium text-slate-700">
                {tr("Subtitle", "Phụ đề")}
              </FieldLabel>
              <Input
                value={subtitle}
                onValueChange={setSubtitle}
                placeholder={tr(
                  "Distribution across active stages",
                  "Phân bổ theo các giai đoạn đang mở",
                )}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
              />
            </Field>

            <Field name="style">
              <FieldLabel className="text-sm font-medium text-slate-700">
                {tr("Display Style", "Kiểu hiển thị")}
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
                {tr("Data Source Module", "Phân hệ nguồn dữ liệu")}
              </FieldLabel>
              <Select
                items={moduleOptions}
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
                  {moduleOptions.map((opt) => (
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

            {showAggregation ? (
              <Field name="aggregation">
                <FieldLabel className="text-sm font-medium text-slate-700">
                  {tr("Aggregation", "Phép tổng hợp")}
                </FieldLabel>
                <Select
                  items={aggregationOptions}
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
                    {aggregationOptions.map((opt) => (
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
                  {tr("Measure Field", "Trường đo lường")}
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
                  {tr("Group By", "Nhóm theo")}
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
                  {tr("Target Goal Value", "Giá trị mục tiêu")}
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
                {tr("Card Width", "Chiều rộng thẻ")}
              </FieldLabel>
              <Select
                items={colSpanOptions}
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
                  {colSpanOptions.map((opt) => (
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
              {tr("Cancel", "Hủy")}
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting || !title.trim()}
              className="inline-flex h-10 items-center rounded-lg bg-blue-700 px-5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting
                ? tr("Saving…", "Đang lưu…")
                : editing
                  ? tr("Update Component", "Cập nhật thành phần")
                  : tr("Add Component", "Thêm thành phần")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
