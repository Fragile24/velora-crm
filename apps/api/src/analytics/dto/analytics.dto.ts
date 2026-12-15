import { BadRequestException } from '@nestjs/common';
import type {
  AnalyticsModule,
  AnalyticsWidgetType,
  DashboardVisibility,
} from '../../generated/prisma/client.js';
import {
  ANALYTICS_MODULES,
  DASHBOARD_VISIBILITIES,
  DATE_RANGE_SET,
  VALID_COL_SPANS,
  WIDGET_STYLE_CATALOG,
  WIDGET_TYPES,
  type AnalyticsDateRange,
  type WidgetConfig,
} from '../analytics.constants.js';

export interface AnalyticsFilterInput {
  dateRange: AnalyticsDateRange;
  ownerId?: string;
}

export interface CreateDashboardDto {
  name: string;
  description?: string | null;
  visibility?: DashboardVisibility;
  allowedRoleIds?: string[];
}

export interface UpdateDashboardDto {
  name?: string;
  description?: string | null;
  visibility?: DashboardVisibility;
  allowedRoleIds?: string[];
  isDefault?: boolean;
}

export interface CreateWidgetDto {
  title: string;
  subtitle?: string | null;
  type: AnalyticsWidgetType;
  style?: string;
  module: AnalyticsModule;
  config?: WidgetConfig;
  colSpan?: number;
}

export interface UpdateWidgetDto {
  title?: string;
  subtitle?: string | null;
  type?: AnalyticsWidgetType;
  style?: string;
  module?: AnalyticsModule;
  config?: WidgetConfig;
  colSpan?: number;
}

export interface ReorderWidgetsDto {
  widgetIds: string[];
}

export interface ExportDashboardDto {
  format?: 'csv' | 'json';
  dateRange?: AnalyticsDateRange;
  ownerId?: string;
}

export interface KpiWidgetData {
  kind: 'KPI';
  value: number;
  previousValue: number;
  deltaPercent: number | null;
  unit: 'number' | 'currency' | 'percent';
  recordCount: number;
  rankings?: { label: string; value: number; count: number }[];
}

export interface ChartWidgetData {
  kind: 'CHART';
  unit: 'number' | 'currency' | 'percent';
  total: number;
  series: { key: string; label: string; value: number; count: number }[];
}

export interface TargetMeterWidgetData {
  kind: 'TARGET_METER';
  actual: number;
  target: number;
  percentage: number;
  remaining: number;
  status: 'ON_TRACK' | 'AT_RISK' | 'BEHIND';
  unit: 'number' | 'currency' | 'percent';
}

export interface FunnelWidgetData {
  kind: 'FUNNEL';
  unit: 'number' | 'currency' | 'percent';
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
  kind: 'COMPARATOR';
  unit: 'number' | 'currency' | 'percent';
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
  kind: 'COHORT';
  columns: { key: string; label: string }[];
  rows: {
    cohort: string;
    total: number;
    cells: { key: string; count: number; percent: number }[];
  }[];
}

export interface QuadrantWidgetData {
  kind: 'QUADRANT';
  xLabel: string;
  yLabel: string;
  xUnit: 'number' | 'currency';
  yUnit: 'number' | 'currency';
  benchmarkX: number;
  benchmarkY: number;
  points: {
    key: string;
    label: string;
    x: number;
    y: number;
    quadrant: 'TOP_RIGHT' | 'TOP_LEFT' | 'BOTTOM_RIGHT' | 'BOTTOM_LEFT';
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

export interface AnalyticsWidgetDto {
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

export interface AnalyticsDashboardSummaryDto {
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
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsDashboardDetailDto
  extends AnalyticsDashboardSummaryDto {
  filters: AnalyticsFilterInput;
  widgets: AnalyticsWidgetDto[];
}

export interface HomeAnalyticsDto {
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

const VALID_TYPE_SET = new Set<string>(WIDGET_TYPES);
const VALID_MODULE_SET = new Set<string>(ANALYTICS_MODULES);
const VALID_VISIBILITY_SET = new Set<string>(DASHBOARD_VISIBILITIES);
const VALID_SPAN_SET = new Set<number>(VALID_COL_SPANS);

export function parseAnalyticsFilters(query: {
  dateRange?: string;
  ownerId?: string;
}): AnalyticsFilterInput {
  const rawRange = query.dateRange?.trim().toUpperCase() ?? 'ALL_TIME';
  const dateRange: AnalyticsDateRange = DATE_RANGE_SET.has(rawRange)
    ? (rawRange as AnalyticsDateRange)
    : 'ALL_TIME';
  const ownerId = query.ownerId?.trim();
  return {
    dateRange,
    ...(ownerId && ownerId !== '__all__' ? { ownerId } : {}),
  };
}

export function validateCreateDashboard(
  raw: CreateDashboardDto,
): Required<Pick<CreateDashboardDto, 'name' | 'visibility' | 'allowedRoleIds'>> & {
  description: string | null;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BadRequestException('Request body must be an object');
  }
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name || name.length > 100) {
    throw new BadRequestException(
      'Dashboard name is required and must be 100 characters or fewer',
    );
  }
  const visibility = raw.visibility ?? 'ALL_USERS';
  if (!VALID_VISIBILITY_SET.has(visibility)) {
    throw new BadRequestException(`Invalid visibility "${visibility}"`);
  }
  const description =
    typeof raw.description === 'string' && raw.description.trim()
      ? raw.description.trim().slice(0, 500)
      : null;
  const allowedRoleIds = Array.isArray(raw.allowedRoleIds)
    ? raw.allowedRoleIds
        .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim())
    : [];

  return { name, description, visibility, allowedRoleIds };
}

export function validateAllowedRoleIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    throw new BadRequestException('allowedRoleIds must be an array');
  }
  return Array.from(
    new Set(
      raw.map((id) => {
        if (typeof id !== 'string' || !id.trim()) {
          throw new BadRequestException('allowedRoleIds must contain valid role IDs');
        }
        return id.trim();
      }),
    ),
  );
}

export function validateWidgetPayload(
  raw: CreateWidgetDto,
): {
  title: string;
  subtitle: string | null;
  type: AnalyticsWidgetType;
  style: string;
  module: AnalyticsModule;
  config: WidgetConfig;
  colSpan: number;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BadRequestException('Request body must be an object');
  }
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title || title.length > 120) {
    throw new BadRequestException(
      'Component title is required and must be 120 characters or fewer',
    );
  }
  if (!raw.type || !VALID_TYPE_SET.has(raw.type)) {
    throw new BadRequestException(`Invalid component type "${String(raw.type)}"`);
  }
  if (!raw.module || !VALID_MODULE_SET.has(raw.module)) {
    throw new BadRequestException(`Invalid module "${String(raw.module)}"`);
  }
  const allowedStyles = WIDGET_STYLE_CATALOG[raw.type].styles.map(
    (item) => item.value,
  );
  const style =
    raw.style && allowedStyles.includes(raw.style)
      ? raw.style
      : allowedStyles[0];
  const colSpan =
    typeof raw.colSpan === 'number' && VALID_SPAN_SET.has(raw.colSpan)
      ? raw.colSpan
      : raw.type === 'KPI'
        ? 3
        : 6;
  const subtitle =
    typeof raw.subtitle === 'string' && raw.subtitle.trim()
      ? raw.subtitle.trim().slice(0, 180)
      : null;
  const config: WidgetConfig =
    raw.config && typeof raw.config === 'object' ? { ...raw.config } : {};

  return {
    title,
    subtitle,
    type: raw.type,
    style,
    module: raw.module,
    config,
    colSpan,
  };
}
