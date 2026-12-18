import type {
  AnalyticsModule,
  AnalyticsWidget,
} from '../generated/prisma/client.js';
import { formatEnumLabel, type WidgetConfig } from './analytics.constants.js';
import type {
  ChartWidgetData,
  CohortWidgetData,
  ComparatorWidgetData,
  ComputedWidgetData,
  FunnelWidgetData,
  KpiWidgetData,
  QuadrantWidgetData,
  TargetMeterWidgetData,
} from './dto/analytics.dto.js';

export interface NormalizedRecord {
  id: string;
  ownerId: string | null;
  ownerName: string;
  createdAt: Date;
  anchorDate: Date;
  fields: Record<string, string | number | null>;
}

export const DEAL_FUNNEL_ORDER = [
  'LEAD',
  'QUALIFIED',
  'PROPOSAL',
  'NEGOTIATION',
  'WON',
];

const LEAD_FUNNEL_ORDER = [
  'NEW',
  'NOT_CONTACTED',
  'ATTEMPTED_TO_CONTACT',
  'CONTACTED',
  'PRE_QUALIFIED',
];

const ACTIVITY_FUNNEL_ORDER = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'WAITING',
  'COMPLETED',
];

const CONTACT_FUNNEL_ORDER = ['LEAD', 'ACTIVE', 'INACTIVE'];
const ACCOUNT_FUNNEL_ORDER = ['PROSPECT', 'CUSTOMER', 'PARTNER'];
const CAMPAIGN_FUNNEL_ORDER = ['PLANNED', 'IN_PROGRESS', 'COMPLETED'];

export function toNullableNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function toNumber(raw: unknown): number {
  return toNullableNumber(raw) ?? 0;
}

export function toMonthKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function aggregate(rows: NormalizedRecord[], config: WidgetConfig): number {
  const op = config.aggregation ?? 'COUNT';
  const field = config.measureField ?? 'id';
  if (op === 'COUNT' || field === 'id') {
    return rows.length;
  }
  if (op === 'AVG') {
    let sum = 0;
    let count = 0;
    for (const row of rows) {
      const value = toNullableNumber(row.fields[field]);
      if (value !== null) {
        sum += value;
        count += 1;
      }
    }
    return count > 0 ? Math.round((sum / count) * 100) / 100 : 0;
  }
  const sum = rows.reduce((acc, row) => acc + toNumber(row.fields[field]), 0);
  return Math.round(sum * 100) / 100;
}

function formatGroupLabel(groupBy: string, key: string): string {
  if (
    groupBy === 'owner' ||
    groupBy === 'industry' ||
    groupBy === 'department' ||
    groupBy === 'createdMonth' ||
    groupBy === 'closeMonth' ||
    groupBy === 'currency'
  ) {
    return key;
  }
  return formatEnumLabel(key);
}

function groupKey(row: NormalizedRecord, groupBy: string): string {
  if (groupBy === 'owner') {
    return row.ownerId ?? 'unassigned';
  }
  return String(row.fields[groupBy] ?? 'Unspecified');
}

function bucketLabel(
  groupBy: string,
  key: string,
  bucket?: NormalizedRecord[],
): string {
  if (groupBy === 'owner') {
    return bucket?.[0]?.ownerName ?? 'Unassigned';
  }
  return formatGroupLabel(groupBy, key);
}

const CURRENCY_FIELDS = new Set([
  'valueCents',
  'annualRevenue',
  'budget',
  'expectedRevenue',
]);

function isCurrencyField(field: string | undefined): boolean {
  return Boolean(field && CURRENCY_FIELDS.has(field));
}

export function applyWidgetFilter(
  rows: NormalizedRecord[],
  config: WidgetConfig,
): NormalizedRecord[] {
  if (
    !config.filterField ||
    !Array.isArray(config.filterValues) ||
    config.filterValues.length === 0
  ) {
    return rows;
  }
  const allowed = new Set(config.filterValues);
  return rows.filter((row) => {
    const value = row.fields[config.filterField!];
    return typeof value === 'string' && allowed.has(value);
  });
}

export function evaluateWidgetData(
  widget: AnalyticsWidget,
  config: WidgetConfig,
  currentRows: NormalizedRecord[],
  previousRows: NormalizedRecord[],
): ComputedWidgetData {
  switch (widget.type) {
    case 'KPI':
      return computeKpi(widget.style, config, currentRows, previousRows);
    case 'CHART':
      return computeChart(widget.module, config, currentRows);
    case 'TARGET_METER':
      return computeTargetMeter(config, currentRows);
    case 'FUNNEL':
      return computeFunnel(widget.module, config, currentRows);
    case 'COMPARATOR':
      return computeComparator(widget.module, config, currentRows);
    case 'COHORT':
      return computeCohort(widget.module, config, currentRows);
    case 'QUADRANT':
      return computeQuadrant(widget.module, config, currentRows);
  }
}

function computeKpi(
  style: string,
  config: WidgetConfig,
  currentRows: NormalizedRecord[],
  previousRows: NormalizedRecord[],
): KpiWidgetData {
  const value = aggregate(currentRows, config);
  const previousValue = aggregate(previousRows, config);
  const deltaPercent =
    previousValue > 0
      ? Math.round(((value - previousValue) / previousValue) * 1000) / 10
      : null;

  let rankings: KpiWidgetData['rankings'];
  if (style === 'RANKING') {
    const groupBy = config.groupBy ?? 'owner';
    const buckets = new Map<string, NormalizedRecord[]>();
    for (const row of currentRows) {
      const key = groupKey(row, groupBy);
      const list = buckets.get(key) ?? [];
      list.push(row);
      buckets.set(key, list);
    }
    rankings = Array.from(buckets.entries())
      .map(([key, bucket]) => ({
        label: bucketLabel(groupBy, key, bucket),
        value: aggregate(bucket, config),
        count: bucket.length,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, config.limit ?? 5);
  }

  return {
    kind: 'KPI',
    value,
    previousValue,
    deltaPercent,
    unit: config.unit ?? 'number',
    recordCount: currentRows.length,
    ...(rankings ? { rankings } : {}),
  };
}

function computeChart(
  module: AnalyticsModule,
  config: WidgetConfig,
  rows: NormalizedRecord[],
): ChartWidgetData {
  const groupBy =
    config.groupBy ??
    (module === 'DEALS'
      ? 'stage'
      : module === 'LEADS'
        ? 'leadStatus'
        : module === 'ACCOUNTS'
          ? 'type'
          : 'status');
  const buckets = new Map<string, NormalizedRecord[]>();
  for (const row of rows) {
    const key = groupKey(row, groupBy);
    const list = buckets.get(key) ?? [];
    list.push(row);
    buckets.set(key, list);
  }

  const series = Array.from(buckets.entries()).map(([key, bucket]) => ({
    key,
    label: bucketLabel(groupBy, key, bucket),
    value: aggregate(bucket, config),
    count: bucket.length,
  }));

  if (groupBy === 'createdMonth' || groupBy === 'closeMonth') {
    series.sort((a, b) => a.key.localeCompare(b.key));
  } else if (groupBy === 'stage') {
    const order = [...DEAL_FUNNEL_ORDER, 'LOST'];
    series.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  } else {
    series.sort((a, b) => b.value - a.value);
  }

  const isChronological = groupBy === 'createdMonth' || groupBy === 'closeMonth';
  const limited = config.limit
    ? isChronological
      ? series.slice(-config.limit)
      : series.slice(0, config.limit)
    : series;
  const total = aggregate(rows, config);

  return {
    kind: 'CHART',
    unit: config.unit ?? 'number',
    total: Math.round(total * 100) / 100,
    series: limited,
  };
}

function computeTargetMeter(
  config: WidgetConfig,
  rows: NormalizedRecord[],
): TargetMeterWidgetData {
  const actual = aggregate(rows, config);
  const target = Math.max(1, toNumber(config.targetValue) || 100);
  const percentage = Math.round((actual / target) * 1000) / 10;
  const remaining = Math.max(0, Math.round((target - actual) * 100) / 100);
  const status: TargetMeterWidgetData['status'] =
    percentage >= 80 ? 'ON_TRACK' : percentage >= 50 ? 'AT_RISK' : 'BEHIND';

  return {
    kind: 'TARGET_METER',
    actual,
    target,
    percentage,
    remaining,
    status,
    unit: config.unit ?? 'currency',
  };
}

function computeFunnel(
  module: AnalyticsModule,
  config: WidgetConfig,
  rows: NormalizedRecord[],
): FunnelWidgetData {
  const stageField =
    config.stageField ??
    (module === 'DEALS'
      ? 'stage'
      : module === 'LEADS'
        ? 'leadStatus'
        : module === 'ACCOUNTS'
          ? 'type'
          : 'status');
  const measureField =
    config.measureField ??
    (module === 'DEALS'
      ? 'valueCents'
      : module === 'LEADS' || module === 'ACCOUNTS'
        ? 'annualRevenue'
        : 'id');
  const orderedKeys =
    module === 'DEALS'
      ? DEAL_FUNNEL_ORDER
      : module === 'LEADS'
        ? LEAD_FUNNEL_ORDER
        : module === 'ACTIVITIES'
          ? ACTIVITY_FUNNEL_ORDER
          : module === 'CONTACTS'
            ? CONTACT_FUNNEL_ORDER
            : module === 'ACCOUNTS'
              ? ACCOUNT_FUNNEL_ORDER
              : CAMPAIGN_FUNNEL_ORDER;

  const buckets = new Map<string, { count: number; value: number }>();
  for (const key of orderedKeys) {
    buckets.set(key, { count: 0, value: 0 });
  }
  for (const row of rows) {
    const key = String(row.fields[stageField] ?? '');
    if (!key) continue;
    const entry = buckets.get(key) ?? { count: 0, value: 0 };
    entry.count += 1;
    entry.value +=
      measureField === 'id' ? 1 : toNumber(row.fields[measureField]);
    buckets.set(key, entry);
  }

  const orderedKeysSet = new Set(orderedKeys);
  const extraKeys = Array.from(buckets.keys())
    .filter((key) => !orderedKeysSet.has(key))
    .sort((a, b) => a.localeCompare(b));
  const stageKeys = [...orderedKeys, ...extraKeys];
  const rawStages = stageKeys.map((key) => ({
    key,
    label: formatEnumLabel(key),
    count: buckets.get(key)?.count ?? 0,
    value: Math.round((buckets.get(key)?.value ?? 0) * 100) / 100,
  }));

  const maxCount = Math.max(1, ...rawStages.map((s) => s.count));
  const stages = rawStages.map((stage, idx) => {
    const prev = idx > 0 ? rawStages[idx - 1].count : null;
    return {
      ...stage,
      conversionFromPrevious:
        prev && prev > 0 ? Math.round((stage.count / prev) * 1000) / 10 : null,
      shareOfTop: Math.round((stage.count / maxCount) * 1000) / 10,
    };
  });

  const totalCount = rows.length;
  const lastCount = rawStages[rawStages.length - 1]?.count ?? 0;
  const overallConversionPercent =
    totalCount > 0 ? Math.round((lastCount / totalCount) * 1000) / 10 : 0;

  return {
    kind: 'FUNNEL',
    unit: config.unit ?? (measureField === 'id' ? 'number' : 'currency'),
    overallConversionPercent,
    stages,
  };
}

function computeComparator(
  module: AnalyticsModule,
  config: WidgetConfig,
  rows: NormalizedRecord[],
): ComparatorWidgetData {
  const groupBy = config.groupBy ?? 'owner';
  const buckets = new Map<string, NormalizedRecord[]>();
  for (const row of rows) {
    const key = groupKey(row, groupBy);
    const list = buckets.get(key) ?? [];
    list.push(row);
    buckets.set(key, list);
  }

  const hasExplicitMeasure =
    typeof config.measureField === 'string' &&
    config.measureField.length > 0 &&
    config.measureField !== 'id';
  const usesCountAggregation =
    config.aggregation === 'COUNT' || config.measureField === 'id';
  let primaryLabel = config.measureField
    ? formatEnumLabel(config.measureField)
    : 'Metric A';
  let secondaryLabel = config.secondaryMeasureField
    ? formatEnumLabel(config.secondaryMeasureField)
    : 'Count';
  const useDealsComparison =
    module === 'DEALS' &&
    (!config.measureField || config.measureField === 'valueCents') &&
    (!config.aggregation || config.aggregation === 'SUM');
  const useCampaignsComparison =
    module === 'CAMPAIGNS' &&
    (!config.measureField || config.measureField === 'expectedRevenue') &&
    config.aggregation !== 'COUNT';
  const useActivitiesComparison =
    module === 'ACTIVITIES' && !hasExplicitMeasure && !usesCountAggregation;
  const useLeadsComparison =
    module === 'LEADS' && !hasExplicitMeasure && !usesCountAggregation;
  if (useDealsComparison) {
    primaryLabel = 'Closed Won';
    secondaryLabel = 'Open Pipeline';
  } else if (useCampaignsComparison) {
    primaryLabel = 'Expected Revenue';
    secondaryLabel = 'Budget';
  } else if (useActivitiesComparison) {
    primaryLabel = 'Completed';
    secondaryLabel = 'Open';
  } else if (useLeadsComparison) {
    primaryLabel = 'Qualified / Hot';
    secondaryLabel = 'Total Leads';
  }

  const comparedRows = Array.from(buckets.entries()).map(([key, bucket]) => {
    let primaryValue = 0;
    let secondaryValue = 0;

    if (useDealsComparison) {
      for (const row of bucket) {
        const val = toNumber(row.fields.valueCents);
        if (row.fields.stage === 'WON') primaryValue += val;
        else if (row.fields.stage !== 'LOST') secondaryValue += val;
      }
    } else if (useCampaignsComparison) {
      for (const row of bucket) {
        primaryValue += toNumber(row.fields.expectedRevenue);
        secondaryValue += toNumber(row.fields.budget);
      }
    } else if (useActivitiesComparison) {
      for (const row of bucket) {
        if (row.fields.status === 'COMPLETED') primaryValue += 1;
        else if (row.fields.status !== 'CANCELLED') secondaryValue += 1;
      }
    } else if (useLeadsComparison) {
      secondaryValue = bucket.length;
      for (const row of bucket) {
        if (
          row.fields.leadStatus === 'PRE_QUALIFIED' ||
          row.fields.rating === 'HOT'
        ) {
          primaryValue += 1;
        }
      }
    } else {
      primaryValue = aggregate(bucket, {
        ...config,
        measureField: config.measureField ?? 'id',
        aggregation: config.aggregation ?? 'SUM',
      });
      secondaryValue = config.secondaryMeasureField
        ? aggregate(bucket, {
            ...config,
            measureField: config.secondaryMeasureField,
            aggregation: config.aggregation ?? 'SUM',
          })
        : bucket.length;
    }

    const denom = primaryValue + secondaryValue;
    const ratioPercent =
      useCampaignsComparison
        ? secondaryValue > 0
          ? Math.round(((primaryValue - secondaryValue) / secondaryValue) * 100)
          : null
        : useLeadsComparison
          ? secondaryValue > 0
            ? Math.round((primaryValue / secondaryValue) * 100)
            : null
          : denom > 0
            ? Math.round((primaryValue / denom) * 100)
            : null;

    return {
      key,
      label: bucketLabel(groupBy, key, bucket),
      primaryValue: Math.round(primaryValue * 100) / 100,
      secondaryValue: Math.round(secondaryValue * 100) / 100,
      count: bucket.length,
      ratioPercent,
    };
  });

  comparedRows.sort(
    (a, b) =>
      b.primaryValue + b.secondaryValue - (a.primaryValue + a.secondaryValue),
  );

  const currencyFields = new Set([
    'valueCents',
    'annualRevenue',
    'budget',
    'expectedRevenue',
  ]);
  const isCurrencyMeasure = Boolean(
    (config.measureField && currencyFields.has(config.measureField)) ||
      (config.secondaryMeasureField &&
        currencyFields.has(config.secondaryMeasureField)),
  );

  return {
    kind: 'COMPARATOR',
    unit:
      config.unit ??
      (module === 'DEALS' || module === 'CAMPAIGNS' || isCurrencyMeasure
        ? 'currency'
        : 'number'),
    primaryLabel,
    secondaryLabel,
    rows: comparedRows.slice(0, config.limit ?? 8),
  };
}

function computeCohort(
  module: AnalyticsModule,
  config: WidgetConfig,
  rows: NormalizedRecord[],
): CohortWidgetData {
  const colField =
    config.groupBy ??
    (module === 'DEALS'
      ? 'stage'
      : module === 'LEADS'
        ? 'leadStatus'
        : module === 'ACCOUNTS'
          ? 'type'
          : 'status');

  const monthKeys = new Set(rows.map((row) => toMonthKey(row.anchorDate)));
  const useMonthCohort = monthKeys.size >= 2;
  const fallbackCohortField =
    module === 'LEADS'
      ? 'leadSource'
      : module === 'DEALS' || module === 'ACTIVITIES'
        ? 'owner'
        : module === 'ACCOUNTS'
          ? 'industry'
          : module === 'CONTACTS'
            ? 'department'
            : 'type';

  const colSet = new Set<string>();
  const cohortMap = new Map<string, Map<string, number>>();
  const cohortTotals = new Map<string, number>();

  const cohortLabels = new Map<string, string>();
  for (const row of rows) {
    const cohortKey = useMonthCohort
      ? toMonthKey(row.anchorDate)
      : fallbackCohortField === 'owner'
        ? groupKey(row, 'owner')
        : formatGroupLabel(
            fallbackCohortField,
            String(row.fields[fallbackCohortField] ?? 'Unspecified'),
          );
    if (!cohortLabels.has(cohortKey)) {
      cohortLabels.set(
        cohortKey,
        fallbackCohortField === 'owner'
          ? (row.ownerName ?? 'Unassigned')
          : cohortKey,
      );
    }
    const colKey = String(row.fields[colField] ?? 'OTHER');
    colSet.add(colKey);

    const cellMap = cohortMap.get(cohortKey) ?? new Map<string, number>();
    cellMap.set(colKey, (cellMap.get(colKey) ?? 0) + 1);
    cohortMap.set(cohortKey, cellMap);
    cohortTotals.set(cohortKey, (cohortTotals.get(cohortKey) ?? 0) + 1);
  }

  const preferredOrder =
    module === 'DEALS'
      ? [...DEAL_FUNNEL_ORDER, 'LOST']
      : module === 'LEADS'
        ? LEAD_FUNNEL_ORDER
        : [];
  const columnKeys = Array.from(colSet)
    .sort((a, b) => {
      const ai = preferredOrder.indexOf(a);
      const bi = preferredOrder.indexOf(b);
      if (ai !== -1 || bi !== -1) {
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      }
      return a.localeCompare(b);
    })
    .slice(0, 6);

  const cohortRows = Array.from(cohortMap.entries())
    .map(([cohortKey, cellMap]) => {
      const total = cohortTotals.get(cohortKey) ?? 0;
      return {
        cohort: cohortLabels.get(cohortKey) ?? cohortKey,
        total,
        cells: columnKeys.map((key) => {
          const count = cellMap.get(key) ?? 0;
          return {
            key,
            count,
            percent: total > 0 ? Math.round((count / total) * 100) : 0,
          };
        }),
      };
    })
    .sort((a, b) =>
      useMonthCohort ? a.cohort.localeCompare(b.cohort) : b.total - a.total,
    );
  const limitedCohortRows = useMonthCohort
    ? cohortRows.slice(-7)
    : cohortRows.slice(0, 7);

  return {
    kind: 'COHORT',
    columns: columnKeys.map((key) => ({
      key,
      label: formatGroupLabel(colField, key),
    })),
    rows: limitedCohortRows,
  };
}

function computeQuadrant(
  module: AnalyticsModule,
  config: WidgetConfig,
  rows: NormalizedRecord[],
): QuadrantWidgetData {
  const groupBy =
    config.groupBy ?? (module === 'CAMPAIGNS' ? 'type' : 'owner');
  const yField =
    config.measureField ??
    (module === 'DEALS'
      ? 'valueCents'
      : module === 'CAMPAIGNS'
        ? 'expectedRevenue'
        : module === 'LEADS' || module === 'ACCOUNTS'
          ? 'annualRevenue'
          : module === 'CONTACTS'
            ? 'id'
            : 'durationMinutes');
  const xField = config.secondaryMeasureField;

  const buckets = new Map<string, NormalizedRecord[]>();
  for (const row of rows) {
    const key = groupKey(row, groupBy);
    const list = buckets.get(key) ?? [];
    list.push(row);
    buckets.set(key, list);
  }

  const rawPoints = Array.from(buckets.entries()).map(([key, bucket]) => {
    const x = xField
      ? bucket.reduce((acc, row) => acc + toNumber(row.fields[xField]), 0)
      : bucket.length;
    const y = bucket.reduce((acc, row) => acc + toNumber(row.fields[yField]), 0);
    return {
      key,
      label: bucketLabel(groupBy, key, bucket),
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
    };
  });

  const avgX =
    rawPoints.length > 0
      ? rawPoints.reduce((acc, p) => acc + p.x, 0) / rawPoints.length
      : 0;
  const avgY =
    rawPoints.length > 0
      ? rawPoints.reduce((acc, p) => acc + p.y, 0) / rawPoints.length
      : 0;

  const benchmarkX =
    typeof config.benchmarkX === 'number'
      ? config.benchmarkX
      : Math.round(avgX * 100) / 100;
  const benchmarkY =
    typeof config.benchmarkY === 'number'
      ? config.benchmarkY
      : Math.round(avgY * 100) / 100;

  const resolveUnit = (field: string | undefined): 'number' | 'currency' => {
    if (config.unit === 'number' || config.unit === 'percent') return 'number';
    if (config.unit === 'currency') return 'currency';
    return isCurrencyField(field) ? 'currency' : 'number';
  };

  return {
    kind: 'QUADRANT',
    xLabel: config.xLabel ?? (xField ? formatEnumLabel(xField) : 'Record Count'),
    yLabel: config.yLabel ?? formatEnumLabel(yField),
    xUnit: xField ? resolveUnit(xField) : 'number',
    yUnit: resolveUnit(yField),
    benchmarkX,
    benchmarkY,
    points: rawPoints.map((point) => ({
      ...point,
      quadrant:
        point.x >= benchmarkX && point.y >= benchmarkY
          ? 'TOP_RIGHT'
          : point.x < benchmarkX && point.y >= benchmarkY
            ? 'TOP_LEFT'
            : point.x >= benchmarkX
              ? 'BOTTOM_RIGHT'
              : 'BOTTOM_LEFT',
    })),
  };
}
