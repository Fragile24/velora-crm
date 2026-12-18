export type AnalyticsDateRange =
  | "ALL_TIME"
  | "THIS_MONTH"
  | "LAST_30_DAYS"
  | "THIS_QUARTER"
  | "LAST_90_DAYS"
  | "THIS_YEAR";

export type DashboardVisibility = "ALL_USERS" | "ONLY_ME" | "CUSTOM";

export type AnalyticsWidgetType =
  | "KPI"
  | "CHART"
  | "TARGET_METER"
  | "FUNNEL"
  | "COMPARATOR"
  | "COHORT"
  | "QUADRANT";

export type AnalyticsModule =
  | "LEADS"
  | "DEALS"
  | "CONTACTS"
  | "ACCOUNTS"
  | "ACTIVITIES"
  | "CAMPAIGNS";

export type AggregationOp = "COUNT" | "SUM" | "AVG";

export interface WidgetConfig {
  aggregation?: AggregationOp;
  measureField?: string;
  groupBy?: string;
  secondaryMeasureField?: string;
  stageField?: string;
  filterField?: string;
  filterValues?: string[];
  targetValue?: number;
  unit?: "number" | "currency" | "percent";
  benchmarkX?: number;
  benchmarkY?: number;
  xLabel?: string;
  yLabel?: string;
  limit?: number;
}

export interface AnalyticsFilterState {
  dateRange: AnalyticsDateRange;
  ownerId: string;
}

export interface KpiWidgetData {
  kind: "KPI";
  value: number;
  previousValue: number;
  deltaPercent: number | null;
  unit: "number" | "currency" | "percent";
  currency?: string;
  recordCount: number;
  rankings?: { label: string; value: number; count: number }[];
}

export interface ChartWidgetData {
  kind: "CHART";
  unit: "number" | "currency" | "percent";
  currency?: string;
  total: number;
  series: { key: string; label: string; value: number; count: number }[];
}

export interface TargetMeterWidgetData {
  kind: "TARGET_METER";
  actual: number;
  target: number;
  percentage: number;
  remaining: number;
  status: "ON_TRACK" | "AT_RISK" | "BEHIND";
  unit: "number" | "currency" | "percent";
  currency?: string;
}

export interface FunnelWidgetData {
  kind: "FUNNEL";
  unit: "number" | "currency" | "percent";
  currency?: string;
  overallConversionPercent: number;
  stages: {
    key: string;
    label: string;
    count: number;
    value: number;
    conversionFromPrevious: number | null;
    shareOfTop: number;
  }[];
}

export interface ComparatorWidgetData {
  kind: "COMPARATOR";
  unit: "number" | "currency" | "percent";
  currency?: string;
  primaryLabel: string;
  secondaryLabel: string;
  rows: {
    key: string;
    label: string;
    primaryValue: number;
    secondaryValue: number;
    count: number;
    ratioPercent: number | null;
  }[];
}

export interface CohortWidgetData {
  kind: "COHORT";
  currency?: string;
  columns: { key: string; label: string }[];
  rows: {
    cohort: string;
    total: number;
    cells: { key: string; count: number; percent: number }[];
  }[];
}

export interface QuadrantWidgetData {
  kind: "QUADRANT";
  xLabel: string;
  yLabel: string;
  xUnit: "number" | "currency";
  yUnit: "number" | "currency";
  currency?: string;
  benchmarkX: number;
  benchmarkY: number;
  points: {
    key: string;
    label: string;
    x: number;
    y: number;
    quadrant: "TOP_RIGHT" | "TOP_LEFT" | "BOTTOM_RIGHT" | "BOTTOM_LEFT";
  }[];
}

export type ComputedWidgetData =
  | KpiWidgetData
  | ChartWidgetData
  | TargetMeterWidgetData
  | FunnelWidgetData
  | ComparatorWidgetData
  | CohortWidgetData
  | QuadrantWidgetData;

export interface AnalyticsWidgetRecord {
  id: string;
  dashboardId: string;
  title: string;
  subtitle: string | null;
  type: AnalyticsWidgetType;
  style: string;
  module: AnalyticsModule;
  config: WidgetConfig;
  colSpan: number;
  position: number;
  data: ComputedWidgetData;
}

export interface AnalyticsDashboardSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isDefault: boolean;
  visibility: DashboardVisibility;
  allowedRoleIds: string[];
  starred: boolean;
  widgetCount: number;
  currency?: string;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsDashboardDetail extends AnalyticsDashboardSummary {
  filters: {
    dateRange: AnalyticsDateRange;
    ownerId?: string;
  };
  widgets: AnalyticsWidgetRecord[];
  truncated?: boolean;
}

export interface AnalyticsCatalog {
  dateRanges: { value: AnalyticsDateRange; label: string }[];
  modules: Record<
    AnalyticsModule,
    {
      label: string;
      measures: { field: string; label: string; unit: "number" | "currency" }[];
      groupBy: { field: string; label: string }[];
    }
  >;
  widgetTypes: Record<
    AnalyticsWidgetType,
    {
      label: string;
      description: string;
      styles: { value: string; label: string }[];
    }
  >;
  colSpans: number[];
}

export interface HomeAnalyticsData {
  currency?: string;
  kpis: {
    openPipelineValue: number;
    closedWonValue: number;
    openDealsCount: number;
    winRatePercent: number;
    totalLeads: number;
    hotLeadsCount: number;
    openTasksCount: number;
    upcomingMeetingsCount: number;
  };
  pipelineByStage: {
    stage: string;
    label: string;
    count: number;
    value: number;
  }[];
  leadsBySource: {
    source: string;
    label: string;
    count: number;
  }[];
  upcomingActivities: {
    id: string;
    type: string;
    subject: string;
    priority: string;
    status: string;
    dueOrStartAt: string | null;
    ownerName: string | null;
  }[];
  topDeals: {
    id: string;
    title: string;
    stage: string;
    value: number;
    accountName: string | null;
    ownerName: string | null;
    expectedCloseAt: string | null;
  }[];
}

export interface CreateDashboardPayload {
  name: string;
  description?: string | null;
  visibility?: DashboardVisibility;
  allowedRoleIds?: string[];
}

export interface CreateWidgetPayload {
  title: string;
  subtitle?: string | null;
  type: AnalyticsWidgetType;
  style?: string;
  module: AnalyticsModule;
  config?: WidgetConfig;
  colSpan?: number;
}
