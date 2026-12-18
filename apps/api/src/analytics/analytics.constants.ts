import type {
  AnalyticsModule,
  AnalyticsWidgetType,
  DashboardVisibility,
} from '../generated/prisma/client.js';

export type AnalyticsDateRange =
  | 'ALL_TIME'
  | 'THIS_MONTH'
  | 'LAST_30_DAYS'
  | 'THIS_QUARTER'
  | 'LAST_90_DAYS'
  | 'THIS_YEAR';

export const DATE_RANGE_OPTIONS: readonly {
  value: AnalyticsDateRange;
  label: string;
}[] = [
  { value: 'ALL_TIME', label: 'All Time' },
  { value: 'THIS_MONTH', label: 'This Month' },
  { value: 'LAST_30_DAYS', label: 'Last 30 Days' },
  { value: 'THIS_QUARTER', label: 'This Quarter' },
  { value: 'LAST_90_DAYS', label: 'Last 90 Days' },
  { value: 'THIS_YEAR', label: 'This Year' },
];

export const DATE_RANGE_SET = new Set<string>(
  DATE_RANGE_OPTIONS.map((item) => item.value),
);

export const WIDGET_TYPES: readonly AnalyticsWidgetType[] = [
  'KPI',
  'CHART',
  'TARGET_METER',
  'FUNNEL',
  'COMPARATOR',
  'COHORT',
  'QUADRANT',
];

export const ANALYTICS_MODULES: readonly AnalyticsModule[] = [
  'LEADS',
  'DEALS',
  'CONTACTS',
  'ACCOUNTS',
  'ACTIVITIES',
  'CAMPAIGNS',
];

export const DASHBOARD_VISIBILITIES: readonly DashboardVisibility[] = [
  'ALL_USERS',
  'ONLY_ME',
  'CUSTOM',
];

export const VALID_COL_SPANS = [3, 4, 5, 6, 7, 8, 12] as const;

export type AggregationOp = 'COUNT' | 'SUM' | 'AVG';

export interface WidgetConfig {
  aggregation?: AggregationOp;
  measureField?: string;
  groupBy?: string;
  secondaryMeasureField?: string;
  stageField?: string;
  filterField?: string;
  filterValues?: string[];
  targetValue?: number;
  unit?: 'number' | 'currency' | 'percent';
  benchmarkX?: number;
  benchmarkY?: number;
  xLabel?: string;
  yLabel?: string;
  limit?: number;
}

export interface SystemWidgetBlueprint {
  title: string;
  subtitle: string;
  type: AnalyticsWidgetType;
  style: string;
  module: AnalyticsModule;
  colSpan: number;
  config: WidgetConfig;
}

export interface SystemDashboardBlueprint {
  slug: string;
  name: string;
  description: string;
  isDefault: boolean;
  widgets: readonly SystemWidgetBlueprint[];
}

export const MODULE_CATALOG: Record<
  AnalyticsModule,
  {
    label: string;
    measures: readonly { field: string; label: string; unit: 'number' | 'currency' }[];
    groupBy: readonly { field: string; label: string }[];
  }
> = {
  LEADS: {
    label: 'Leads',
    measures: [
      { field: 'id', label: 'Lead Count', unit: 'number' },
      { field: 'annualRevenue', label: 'Annual Revenue', unit: 'currency' },
      { field: 'noOfEmployees', label: 'Employees', unit: 'number' },
    ],
    groupBy: [
      { field: 'leadStatus', label: 'Lead Status' },
      { field: 'leadSource', label: 'Lead Source' },
      { field: 'rating', label: 'Lead Rating' },
      { field: 'industry', label: 'Industry' },
      { field: 'owner', label: 'Lead Owner' },
      { field: 'createdMonth', label: 'Created Month' },
    ],
  },
  DEALS: {
    label: 'Deals',
    measures: [
      { field: 'id', label: 'Deal Count', unit: 'number' },
      { field: 'valueCents', label: 'Deal Value', unit: 'currency' },
    ],
    groupBy: [
      { field: 'stage', label: 'Deal Stage' },
      { field: 'owner', label: 'Deal Owner' },
      { field: 'currency', label: 'Currency' },
      { field: 'createdMonth', label: 'Created Month' },
      { field: 'closeMonth', label: 'Expected Close Month' },
    ],
  },
  CONTACTS: {
    label: 'Contacts',
    measures: [{ field: 'id', label: 'Contact Count', unit: 'number' }],
    groupBy: [
      { field: 'status', label: 'Contact Status' },
      { field: 'department', label: 'Department' },
      { field: 'owner', label: 'Contact Owner' },
      { field: 'createdMonth', label: 'Created Month' },
    ],
  },
  ACCOUNTS: {
    label: 'Accounts',
    measures: [
      { field: 'id', label: 'Account Count', unit: 'number' },
      { field: 'annualRevenue', label: 'Annual Revenue', unit: 'currency' },
      { field: 'noOfEmployees', label: 'Employees', unit: 'number' },
    ],
    groupBy: [
      { field: 'type', label: 'Account Type' },
      { field: 'industry', label: 'Industry' },
      { field: 'owner', label: 'Account Owner' },
      { field: 'createdMonth', label: 'Created Month' },
    ],
  },
  ACTIVITIES: {
    label: 'Activities',
    measures: [
      { field: 'id', label: 'Activity Count', unit: 'number' },
      { field: 'durationMinutes', label: 'Call Duration (min)', unit: 'number' },
    ],
    groupBy: [
      { field: 'type', label: 'Activity Type' },
      { field: 'status', label: 'Activity Status' },
      { field: 'priority', label: 'Priority' },
      { field: 'owner', label: 'Assigned To' },
      { field: 'createdMonth', label: 'Created Month' },
    ],
  },
  CAMPAIGNS: {
    label: 'Campaigns',
    measures: [
      { field: 'id', label: 'Campaign Count', unit: 'number' },
      { field: 'budget', label: 'Budget', unit: 'currency' },
      { field: 'expectedRevenue', label: 'Expected Revenue', unit: 'currency' },
    ],
    groupBy: [
      { field: 'type', label: 'Campaign Type' },
      { field: 'status', label: 'Campaign Status' },
      { field: 'owner', label: 'Campaign Owner' },
      { field: 'createdMonth', label: 'Created Month' },
    ],
  },
};

export const WIDGET_STYLE_CATALOG: Record<
  AnalyticsWidgetType,
  {
    label: string;
    description: string;
    styles: readonly { value: string; label: string }[];
  }
> = {
  KPI: {
    label: 'KPI',
    description: 'Single headline metric, growth delta, scorecard, or top rankings.',
    styles: [
      { value: 'STANDARD', label: 'Standard' },
      { value: 'GROWTH', label: 'Growth Index' },
      { value: 'SCORECARD', label: 'Scorecard' },
      { value: 'RANKING', label: 'Rankings' },
    ],
  },
  CHART: {
    label: 'Chart',
    description: 'Bar, horizontal bar, trend line, donut, or pie visualization.',
    styles: [
      { value: 'BAR', label: 'Column Bar' },
      { value: 'HORIZONTAL_BAR', label: 'Horizontal Bar' },
      { value: 'LINE', label: 'Trend Line' },
      { value: 'DONUT', label: 'Donut' },
      { value: 'PIE', label: 'Pie' },
    ],
  },
  TARGET_METER: {
    label: 'Target Meter',
    description: 'Track actual revenue, deals, or activity progress against quota.',
    styles: [
      { value: 'DIAL_GAUGE', label: 'Dial Gauge' },
      { value: 'BAR', label: 'Progress Bar' },
      { value: 'TRAFFIC_LIGHT', label: 'Traffic Light' },
    ],
  },
  FUNNEL: {
    label: 'Funnel',
    description: 'Visualize stage-to-stage conversion and pipeline drop-offs.',
    styles: [{ value: 'STANDARD', label: 'Pipeline Funnel' }],
  },
  COMPARATOR: {
    label: 'Comparator',
    description: 'Contrast two performance metrics side-by-side by rep or segment.',
    styles: [
      { value: 'PAIRED_BAR', label: 'Paired Bars' },
      { value: 'TABLE', label: 'Comparison Table' },
    ],
  },
  COHORT: {
    label: 'Cohort',
    description: 'Evaluate monthly cohort progression across statuses or stages.',
    styles: [{ value: 'HEATMAP', label: 'Cohort Heatmap' }],
  },
  QUADRANT: {
    label: 'Quadrant',
    description: 'Plot two metrics against X/Y benchmarks across four quadrants.',
    styles: [{ value: 'SCATTER', label: '4-Quadrant Scatter' }],
  },
};

export const SYSTEM_DASHBOARD_BLUEPRINTS: readonly SystemDashboardBlueprint[] = [
  {
    slug: 'org-overview',
    name: 'Org Overview',
    description:
      'Executive CRM overview tracking revenue, open pipeline, lead inflow, quota attainment, and rep performance.',
    isDefault: true,
    widgets: [
      {
        title: 'Open Pipeline Value',
        subtitle: 'Active deals in progress',
        type: 'KPI',
        style: 'GROWTH',
        module: 'DEALS',
        colSpan: 3,
        config: {
          aggregation: 'SUM',
          measureField: 'valueCents',
          filterField: 'stage',
          filterValues: ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION'],
          unit: 'currency',
        },
      },
      {
        title: 'Closed Won Revenue',
        subtitle: 'Total won deal value',
        type: 'KPI',
        style: 'GROWTH',
        module: 'DEALS',
        colSpan: 3,
        config: {
          aggregation: 'SUM',
          measureField: 'valueCents',
          filterField: 'stage',
          filterValues: ['WON'],
          unit: 'currency',
        },
      },
      {
        title: 'Total Leads',
        subtitle: 'Captured leads in scope',
        type: 'KPI',
        style: 'GROWTH',
        module: 'LEADS',
        colSpan: 3,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          unit: 'number',
        },
      },
      {
        title: 'Open Activities',
        subtitle: 'Tasks, meetings & calls pending',
        type: 'KPI',
        style: 'SCORECARD',
        module: 'ACTIVITIES',
        colSpan: 3,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          filterField: 'status',
          filterValues: ['NOT_STARTED', 'IN_PROGRESS', 'WAITING'],
          unit: 'number',
        },
      },
      {
        title: 'Revenue Quota Attainment',
        subtitle: 'Closed Won vs $1,200,000 target',
        type: 'TARGET_METER',
        style: 'DIAL_GAUGE',
        module: 'DEALS',
        colSpan: 4,
        config: {
          aggregation: 'SUM',
          measureField: 'valueCents',
          filterField: 'stage',
          filterValues: ['WON'],
          targetValue: 1200000,
          unit: 'currency',
        },
      },
      {
        title: 'Sales Pipeline Funnel',
        subtitle: 'Deal progression from Lead to Won',
        type: 'FUNNEL',
        style: 'STANDARD',
        module: 'DEALS',
        colSpan: 8,
        config: {
          stageField: 'stage',
          measureField: 'valueCents',
          unit: 'currency',
        },
      },
      {
        title: 'Deals Value by Stage',
        subtitle: 'Pipeline distribution across stages',
        type: 'CHART',
        style: 'BAR',
        module: 'DEALS',
        colSpan: 6,
        config: {
          aggregation: 'SUM',
          measureField: 'valueCents',
          groupBy: 'stage',
          unit: 'currency',
        },
      },
      {
        title: 'Leads by Source',
        subtitle: 'Inbound and outbound channel mix',
        type: 'CHART',
        style: 'DONUT',
        module: 'LEADS',
        colSpan: 6,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          groupBy: 'leadSource',
          unit: 'number',
          limit: 8,
        },
      },
      {
        title: 'Rep Pipeline vs Closed Won',
        subtitle: 'Side-by-side sales owner comparator',
        type: 'COMPARATOR',
        style: 'PAIRED_BAR',
        module: 'DEALS',
        colSpan: 12,
        config: {
          groupBy: 'owner',
          measureField: 'valueCents',
          unit: 'currency',
        },
      },
    ],
  },
  {
    slug: 'lead-analytics',
    name: 'Lead Analytics',
    description:
      'Analyze lead generation channels, qualification stages, industry revenue potential, and monthly cohorts.',
    isDefault: false,
    widgets: [
      {
        title: 'Total Leads',
        subtitle: 'All leads in workspace',
        type: 'KPI',
        style: 'GROWTH',
        module: 'LEADS',
        colSpan: 3,
        config: { aggregation: 'COUNT', measureField: 'id', unit: 'number' },
      },
      {
        title: 'Hot Leads',
        subtitle: 'High-intent priority prospects',
        type: 'KPI',
        style: 'SCORECARD',
        module: 'LEADS',
        colSpan: 3,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          filterField: 'rating',
          filterValues: ['HOT'],
          unit: 'number',
        },
      },
      {
        title: 'Pre-Qualified Leads',
        subtitle: 'Ready for pipeline conversion',
        type: 'KPI',
        style: 'GROWTH',
        module: 'LEADS',
        colSpan: 3,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          filterField: 'leadStatus',
          filterValues: ['PRE_QUALIFIED'],
          unit: 'number',
        },
      },
      {
        title: 'Avg Lead Annual Revenue',
        subtitle: 'Estimated company revenue per lead',
        type: 'KPI',
        style: 'STANDARD',
        module: 'LEADS',
        colSpan: 3,
        config: {
          aggregation: 'AVG',
          measureField: 'annualRevenue',
          unit: 'currency',
        },
      },
      {
        title: 'Lead Qualification Funnel',
        subtitle: 'New to Pre-Qualified conversion flow',
        type: 'FUNNEL',
        style: 'STANDARD',
        module: 'LEADS',
        colSpan: 6,
        config: {
          stageField: 'leadStatus',
          measureField: 'annualRevenue',
          unit: 'currency',
        },
      },
      {
        title: 'Leads by Source',
        subtitle: 'Acquisition channel breakdown',
        type: 'CHART',
        style: 'HORIZONTAL_BAR',
        module: 'LEADS',
        colSpan: 6,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          groupBy: 'leadSource',
          unit: 'number',
          limit: 8,
        },
      },
      {
        title: 'Top Lead Owners',
        subtitle: 'Ranked by assigned lead count',
        type: 'KPI',
        style: 'RANKING',
        module: 'LEADS',
        colSpan: 4,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          groupBy: 'owner',
          unit: 'number',
          limit: 5,
        },
      },
      {
        title: 'Lead Potential by Industry',
        subtitle: 'Sum of estimated annual revenue',
        type: 'CHART',
        style: 'BAR',
        module: 'LEADS',
        colSpan: 8,
        config: {
          aggregation: 'SUM',
          measureField: 'annualRevenue',
          groupBy: 'industry',
          unit: 'currency',
          limit: 8,
        },
      },
      {
        title: 'Lead Cohort Progression',
        subtitle: 'Leads by creation period and status',
        type: 'COHORT',
        style: 'HEATMAP',
        module: 'LEADS',
        colSpan: 12,
        config: {
          groupBy: 'leadStatus',
        },
      },
    ],
  },
  {
    slug: 'deal-insights',
    name: 'Deal Insights',
    description:
      'Pipeline forecasting, quota tracking, win/loss analytics, and rep performance quadrants.',
    isDefault: false,
    widgets: [
      {
        title: 'Total Pipeline Value',
        subtitle: 'All active & won deals',
        type: 'KPI',
        style: 'GROWTH',
        module: 'DEALS',
        colSpan: 3,
        config: {
          aggregation: 'SUM',
          measureField: 'valueCents',
          unit: 'currency',
        },
      },
      {
        title: 'Average Deal Size',
        subtitle: 'Mean contract value',
        type: 'KPI',
        style: 'STANDARD',
        module: 'DEALS',
        colSpan: 3,
        config: {
          aggregation: 'AVG',
          measureField: 'valueCents',
          unit: 'currency',
        },
      },
      {
        title: 'Deals Won Count',
        subtitle: 'Closed-won transactions',
        type: 'KPI',
        style: 'SCORECARD',
        module: 'DEALS',
        colSpan: 3,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          filterField: 'stage',
          filterValues: ['WON'],
          unit: 'number',
        },
      },
      {
        title: 'Revenue Quota Progress',
        subtitle: 'Target: $1,200,000',
        type: 'TARGET_METER',
        style: 'TRAFFIC_LIGHT',
        module: 'DEALS',
        colSpan: 3,
        config: {
          aggregation: 'SUM',
          measureField: 'valueCents',
          filterField: 'stage',
          filterValues: ['WON'],
          targetValue: 1200000,
          unit: 'currency',
        },
      },
      {
        title: 'Deal Volume vs Value Quadrant',
        subtitle: 'Owner efficiency benchmarked by deal count and revenue',
        type: 'QUADRANT',
        style: 'SCATTER',
        module: 'DEALS',
        colSpan: 7,
        config: {
          groupBy: 'owner',
          measureField: 'valueCents',
          xLabel: 'Deal Count',
          yLabel: 'Total Deal Value',
          unit: 'currency',
        },
      },
      {
        title: 'Deals by Stage Share',
        subtitle: 'Proportion of deals per stage',
        type: 'CHART',
        style: 'PIE',
        module: 'DEALS',
        colSpan: 5,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          groupBy: 'stage',
          unit: 'number',
        },
      },
      {
        title: 'Expected Close Forecast',
        subtitle: 'Deal value by expected close month',
        type: 'CHART',
        style: 'LINE',
        module: 'DEALS',
        colSpan: 6,
        config: {
          aggregation: 'SUM',
          measureField: 'valueCents',
          groupBy: 'closeMonth',
          unit: 'currency',
        },
      },
      {
        title: 'Deal Stage Cohort Matrix',
        subtitle: 'Deals grouped by close month and current stage',
        type: 'COHORT',
        style: 'HEATMAP',
        module: 'DEALS',
        colSpan: 6,
        config: {
          groupBy: 'stage',
        },
      },
    ],
  },
  {
    slug: 'activity-stats',
    name: 'Activity Stats',
    description:
      'Monitor team execution across tasks, meetings, and logged calls with completion targets.',
    isDefault: false,
    widgets: [
      {
        title: 'Total Activities',
        subtitle: 'Tasks, meetings & calls',
        type: 'KPI',
        style: 'GROWTH',
        module: 'ACTIVITIES',
        colSpan: 3,
        config: { aggregation: 'COUNT', measureField: 'id', unit: 'number' },
      },
      {
        title: 'Completed Activities',
        subtitle: 'Finished customer touchpoints',
        type: 'KPI',
        style: 'SCORECARD',
        module: 'ACTIVITIES',
        colSpan: 3,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          filterField: 'status',
          filterValues: ['COMPLETED'],
          unit: 'number',
        },
      },
      {
        title: 'High & Urgent Priority',
        subtitle: 'Priority items needing attention',
        type: 'KPI',
        style: 'STANDARD',
        module: 'ACTIVITIES',
        colSpan: 3,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          filterField: 'priority',
          filterValues: ['HIGH', 'URGENT'],
          unit: 'number',
        },
      },
      {
        title: 'Total Call Minutes',
        subtitle: 'Logged talk time across reps',
        type: 'KPI',
        style: 'STANDARD',
        module: 'ACTIVITIES',
        colSpan: 3,
        config: {
          aggregation: 'SUM',
          measureField: 'durationMinutes',
          unit: 'number',
        },
      },
      {
        title: 'Activity Completion Target',
        subtitle: 'Completed activities vs 25 goal',
        type: 'TARGET_METER',
        style: 'BAR',
        module: 'ACTIVITIES',
        colSpan: 5,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          filterField: 'status',
          filterValues: ['COMPLETED'],
          targetValue: 25,
          unit: 'number',
        },
      },
      {
        title: 'Activities by Type',
        subtitle: 'Task, meeting, and call mix',
        type: 'CHART',
        style: 'DONUT',
        module: 'ACTIVITIES',
        colSpan: 7,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          groupBy: 'type',
          unit: 'number',
        },
      },
      {
        title: 'Activities by Status',
        subtitle: 'Execution status distribution',
        type: 'CHART',
        style: 'BAR',
        module: 'ACTIVITIES',
        colSpan: 6,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          groupBy: 'status',
          unit: 'number',
        },
      },
      {
        title: 'Owner Execution Comparator',
        subtitle: 'Completed vs open activities per rep',
        type: 'COMPARATOR',
        style: 'TABLE',
        module: 'ACTIVITIES',
        colSpan: 6,
        config: {
          groupBy: 'owner',
          measureField: 'id',
          unit: 'number',
        },
      },
    ],
  },
  {
    slug: 'marketing-metrics',
    name: 'Marketing Metrics',
    description:
      'Evaluate campaign budgets, expected revenue, channel mix, and marketing ROI quadrants.',
    isDefault: false,
    widgets: [
      {
        title: 'Total Campaigns',
        subtitle: 'All planned and active initiatives',
        type: 'KPI',
        style: 'STANDARD',
        module: 'CAMPAIGNS',
        colSpan: 3,
        config: { aggregation: 'COUNT', measureField: 'id', unit: 'number' },
      },
      {
        title: 'Total Marketing Budget',
        subtitle: 'Allocated spend across campaigns',
        type: 'KPI',
        style: 'SCORECARD',
        module: 'CAMPAIGNS',
        colSpan: 3,
        config: {
          aggregation: 'SUM',
          measureField: 'budget',
          unit: 'currency',
        },
      },
      {
        title: 'Expected Revenue',
        subtitle: 'Projected campaign return',
        type: 'KPI',
        style: 'GROWTH',
        module: 'CAMPAIGNS',
        colSpan: 3,
        config: {
          aggregation: 'SUM',
          measureField: 'expectedRevenue',
          unit: 'currency',
        },
      },
      {
        title: 'Active Campaigns',
        subtitle: 'Currently running programs',
        type: 'KPI',
        style: 'STANDARD',
        module: 'CAMPAIGNS',
        colSpan: 3,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          filterField: 'status',
          filterValues: ['IN_PROGRESS'],
          unit: 'number',
        },
      },
      {
        title: 'Budget vs Expected Revenue',
        subtitle: 'Channel-by-channel ROI comparison',
        type: 'COMPARATOR',
        style: 'PAIRED_BAR',
        module: 'CAMPAIGNS',
        colSpan: 7,
        config: {
          groupBy: 'type',
          measureField: 'expectedRevenue',
          secondaryMeasureField: 'budget',
          unit: 'currency',
        },
      },
      {
        title: 'Campaigns by Status',
        subtitle: 'Program lifecycle distribution',
        type: 'CHART',
        style: 'DONUT',
        module: 'CAMPAIGNS',
        colSpan: 5,
        config: {
          aggregation: 'COUNT',
          measureField: 'id',
          groupBy: 'status',
          unit: 'number',
        },
      },
      {
        title: 'Campaign Efficiency Quadrant',
        subtitle: 'Budget invested vs expected revenue by campaign type',
        type: 'QUADRANT',
        style: 'SCATTER',
        module: 'CAMPAIGNS',
        colSpan: 12,
        config: {
          groupBy: 'type',
          measureField: 'expectedRevenue',
          secondaryMeasureField: 'budget',
          xLabel: 'Total Budget',
          yLabel: 'Expected Revenue',
          unit: 'currency',
        },
      },
    ],
  },
];

export function formatEnumLabel(raw: string | null | undefined): string {
  if (!raw) return 'Unspecified';
  return raw
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split('_')
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join(' ');
}
