import { Injectable } from '@nestjs/common';
import { storedToMajor } from '../common/money.js';
import type {
  AnalyticsModule,
  AnalyticsWidget,
} from '../generated/prisma/client.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import {
  formatEnumLabel,
  type AnalyticsDateRange,
  type WidgetConfig,
} from './analytics.constants.js';
import {
  applyWidgetFilter,
  DEAL_FUNNEL_ORDER,
  evaluateWidgetData,
  toMonthKey,
  toNullableNumber,
  type NormalizedRecord,
} from './analytics-evaluators.js';
import type {
  AnalyticsFilterInput,
  ComputedWidgetData,
  HomeAnalyticsDto,
} from './dto/analytics.dto.js';

function resolveDateWindow(range: AnalyticsDateRange): {
  currentStart: Date | null;
  previousStart: Date | null;
  previousEnd: Date | null;
} {
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const periodToDate = (
    start: Date,
    prevStart: Date,
  ): { previousEnd: Date } => {
    const elapsed = now.getTime() - start.getTime();
    const prevEnd = new Date(prevStart.getTime() + Math.max(0, elapsed));
    return {
      previousEnd: new Date(Math.min(prevEnd.getTime(), start.getTime())),
    };
  };

  if (range === 'THIS_MONTH') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const prevStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1),
    );
    return {
      currentStart: start,
      previousStart: prevStart,
      ...periodToDate(start, prevStart),
    };
  }
  if (range === 'LAST_30_DAYS') {
    const start = new Date(now.getTime() - 30 * dayMs);
    const prevStart = new Date(now.getTime() - 60 * dayMs);
    return { currentStart: start, previousStart: prevStart, previousEnd: start };
  }
  if (range === 'THIS_QUARTER') {
    const qMonth = Math.floor(now.getUTCMonth() / 3) * 3;
    const start = new Date(Date.UTC(now.getUTCFullYear(), qMonth, 1));
    const prevStart = new Date(Date.UTC(now.getUTCFullYear(), qMonth - 3, 1));
    return {
      currentStart: start,
      previousStart: prevStart,
      ...periodToDate(start, prevStart),
    };
  }
  if (range === 'LAST_90_DAYS') {
    const start = new Date(now.getTime() - 90 * dayMs);
    const prevStart = new Date(now.getTime() - 180 * dayMs);
    return { currentStart: start, previousStart: prevStart, previousEnd: start };
  }
  if (range === 'THIS_YEAR') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
    const prevStart = new Date(Date.UTC(now.getUTCFullYear() - 1, 0, 1));
    return {
      currentStart: start,
      previousStart: prevStart,
      ...periodToDate(start, prevStart),
    };
  }

  return {
    currentStart: null,
    previousStart: null,
    previousEnd: null,
  };
}

export interface HomeAnalyticsAccess {
  canReadDeals: boolean;
  canReadLeads: boolean;
  canReadActivities: boolean;
}

async function readTenantDefaultCurrency(
  tx: TenantTransactionClient,
  tenantId: string,
): Promise<string> {
  const tenantModel = (
    tx as unknown as {
      tenant?: {
        findUnique?: (args: unknown) => Promise<{ defaultCurrency?: string } | null>;
      };
    }
  ).tenant;
  if (!tenantModel || typeof tenantModel.findUnique !== 'function') {
    return 'USD';
  }
  const tenant = await tenantModel.findUnique({
    where: { id: tenantId },
    select: { defaultCurrency: true },
  });
  return (tenant?.defaultCurrency ?? 'USD').toUpperCase();
}

@Injectable()
export class AnalyticsQueryEngineService {
  constructor(private readonly tenantDb: TenantDbService) {}

  async computeWidgets(
    widgets: readonly AnalyticsWidget[],
    filters: AnalyticsFilterInput,
  ): Promise<Map<string, ComputedWidgetData>> {
    const uniqueModules = Array.from(
      new Set<AnalyticsModule>(widgets.map((widget) => widget.module)),
    );
    const window = resolveDateWindow(filters.dateRange);
    const minCreatedAt = window.previousStart ?? window.currentStart;

    const { datasetByModule, defaultCurrency, truncatedModules } =
      await this.tenantDb.withTenant(
        async (tx, tenantId) => {
          const currency = await readTenantDefaultCurrency(tx, tenantId);
          const entries = await Promise.all(
            uniqueModules.map(async (mod) => {
              const { rows, truncated } = await this.loadModuleRecords(
                tx,
                tenantId,
                mod,
                filters.ownerId,
                minCreatedAt,
              );
              return [mod, rows, truncated] as const;
            }),
          );
          return {
            datasetByModule: new Map<AnalyticsModule, NormalizedRecord[]>(
              entries.map(([mod, rows]) => [mod, rows]),
            ),
            defaultCurrency: currency,
            truncatedModules: entries
              .filter(([, , truncated]) => truncated)
              .map(([mod]) => mod),
          };
        },
        { maxWait: 10_000, timeout: 30_000 },
      );
    const results = new Map<string, ComputedWidgetData>();
    if (truncatedModules.length > 0) {
      (
        results as Map<string, ComputedWidgetData> & { truncated?: boolean }
      ).truncated = true;
    }

    for (const widget of widgets) {
      let allRows = datasetByModule.get(widget.module) ?? [];
      const config = (widget.config ?? {}) as WidgetConfig;
      if (
        widget.module === 'DEALS' &&
        config.groupBy !== 'currency' &&
        config.filterField !== 'currency' &&
        this.dealWidgetUsesValue(widget.type, config)
      ) {
        allRows = this.selectSingleCurrency(allRows, defaultCurrency);
      }
      const filteredAll = applyWidgetFilter(allRows, config);

      const currentRows = window.currentStart
        ? filteredAll.filter((row) => row.createdAt >= window.currentStart!)
        : filteredAll;
      const previousRows =
        window.previousStart && window.previousEnd
          ? filteredAll.filter(
              (row) =>
                row.createdAt >= window.previousStart! &&
                row.createdAt < window.previousEnd!,
            )
          : [];

      const computed = evaluateWidgetData(
        widget,
        config,
        currentRows,
        previousRows,
      );
      if (widget.module === 'DEALS') {
        results.set(widget.id, { ...computed, currency: defaultCurrency });
      } else {
        results.set(widget.id, computed);
      }
    }

    return results;
  }

  private dealWidgetUsesValue(
    type: AnalyticsWidget['type'],
    config: WidgetConfig,
  ): boolean {
    if (config.aggregation === 'SUM' || config.aggregation === 'AVG') {
      return true;
    }
    if (
      (config.measureField && config.measureField !== 'id') ||
      (config.secondaryMeasureField && config.secondaryMeasureField !== 'id')
    ) {
      return true;
    }
    if (type === 'FUNNEL' || type === 'COMPARATOR' || type === 'QUADRANT') {
      return config.aggregation !== 'COUNT' && config.measureField !== 'id';
    }
    return false;
  }

  async computeHomeAnalytics(
    access: HomeAnalyticsAccess = {
      canReadDeals: true,
      canReadLeads: true,
      canReadActivities: true,
    },
  ): Promise<HomeAnalyticsDto> {
    return this.tenantDb.withTenant(
      async (tx, tenantId) => {
        const currency = await readTenantDefaultCurrency(tx, tenantId);
        const openStages = [
          'LEAD',
          'QUALIFIED',
          'PROPOSAL',
          'NEGOTIATION',
        ] as const;
        const openStatuses = ['NOT_STARTED', 'IN_PROGRESS', 'WAITING'] as const;

        const [
          stageCounts,
          stageValueSums,
          topDealRows,
          totalLeads,
          hotLeadsCount,
          leadSourceGroups,
          openTasksCount,
          upcomingMeetingsCount,
          upcomingActivityRows,
        ] = await Promise.all([
          access.canReadDeals
            ? tx.deal.groupBy({
                by: ['stage'],
                where: { tenantId },
                _count: { _all: true },
              })
            : Promise.resolve([]),
          access.canReadDeals
            ? tx.deal.groupBy({
                by: ['stage'],
                where: {
                  tenantId,
                  currency: { equals: currency, mode: 'insensitive' },
                },
                _sum: { valueCents: true },
              })
            : Promise.resolve([]),
          access.canReadDeals
            ? tx.deal.findMany({
                where: {
                  tenantId,
                  stage: { in: [...openStages] },
                  currency: { equals: currency, mode: 'insensitive' },
                },
                select: {
                  id: true,
                  title: true,
                  stage: true,
                  valueCents: true,
                  currency: true,
                  expectedCloseAt: true,
                  account: { select: { name: true } },
                  owner: { select: { name: true } },
                },
                orderBy: { valueCents: 'desc' },
                take: 6,
              })
            : Promise.resolve([]),
          access.canReadLeads
            ? tx.lead.count({ where: { tenantId } })
            : Promise.resolve(0),
          access.canReadLeads
            ? tx.lead.count({ where: { tenantId, rating: 'HOT' } })
            : Promise.resolve(0),
          access.canReadLeads
            ? tx.lead.groupBy({
                by: ['leadSource'],
                where: { tenantId },
                _count: { _all: true },
              })
            : Promise.resolve([]),
          access.canReadActivities
            ? tx.activity.count({
                where: {
                  tenantId,
                  type: 'TASK',
                  status: { in: [...openStatuses] },
                },
              })
            : Promise.resolve(0),
          access.canReadActivities
            ? tx.activity.count({
                where: {
                  tenantId,
                  type: 'MEETING',
                  status: { in: [...openStatuses] },
                },
              })
            : Promise.resolve(0),
          access.canReadActivities
            ? tx.activity.findMany({
                where: { tenantId, status: { in: [...openStatuses] } },
                select: {
                  id: true,
                  type: true,
                  subject: true,
                  priority: true,
                  status: true,
                  dueAt: true,
                  startAt: true,
                  owner: { select: { name: true } },
                },
                orderBy: [
                  { dueAt: 'asc' },
                  { startAt: 'asc' },
                  { createdAt: 'desc' },
                ],
                take: 6,
              })
            : Promise.resolve([]),
        ]);

        const stageStats = new Map<string, { count: number; value: number }>();
        for (const stage of [...DEAL_FUNNEL_ORDER, 'LOST']) {
          stageStats.set(stage, { count: 0, value: 0 });
        }
        for (const row of stageCounts) {
          const entry = stageStats.get(row.stage) ?? { count: 0, value: 0 };
          entry.count = row._count._all;
          stageStats.set(row.stage, entry);
        }
        for (const row of stageValueSums) {
          const entry = stageStats.get(row.stage) ?? { count: 0, value: 0 };
          entry.value = storedToMajor(row._sum.valueCents ?? 0n, currency);
          stageStats.set(row.stage, entry);
        }

        let openPipelineValue = 0;
        let closedWonValue = 0;
        let openDealsCount = 0;
        let wonCount = 0;
        let lostCount = 0;
        for (const [stage, stat] of stageStats.entries()) {
          if (openStages.includes(stage as (typeof openStages)[number])) {
            openPipelineValue += stat.value;
            openDealsCount += stat.count;
          } else if (stage === 'WON') {
            closedWonValue += stat.value;
            wonCount += stat.count;
          } else if (stage === 'LOST') {
            lostCount += stat.count;
          }
        }

        const closedTotal = wonCount + lostCount;
        const winRatePercent =
          closedTotal > 0 ? Math.round((wonCount / closedTotal) * 100) : 0;

        const leadsBySource = leadSourceGroups
          .map((row) => {
            const source = row.leadSource ?? 'OTHER';
            return {
              source,
              label: formatEnumLabel(source),
              count: row._count._all,
            };
          })
          .sort((a, b) => b.count - a.count)
          .slice(0, 6);

        const upcomingActivities = upcomingActivityRows.map((activity) => {
          const dt = activity.dueAt ?? activity.startAt;
          return {
            id: activity.id,
            type: activity.type,
            subject: activity.subject,
            priority: activity.priority,
            status: activity.status,
            dueOrStartAt: dt ? dt.toISOString() : null,
            ownerName: activity.owner?.name ?? null,
          };
        });

        const topDeals = topDealRows.map((deal) => ({
          id: deal.id,
          title: deal.title,
          stage: deal.stage,
          value: storedToMajor(deal.valueCents, deal.currency),
          accountName: deal.account?.name ?? null,
          ownerName: deal.owner?.name ?? null,
          expectedCloseAt: deal.expectedCloseAt
            ? deal.expectedCloseAt.toISOString()
            : null,
        }));

        return {
          currency,
          kpis: {
            openPipelineValue: Math.round(openPipelineValue),
            closedWonValue: Math.round(closedWonValue),
            openDealsCount,
            winRatePercent,
            totalLeads,
            hotLeadsCount,
            openTasksCount,
            upcomingMeetingsCount,
          },
          pipelineByStage: Array.from(stageStats.entries()).map(
            ([stage, stat]) => ({
              stage,
              label: formatEnumLabel(stage),
              count: stat.count,
              value: Math.round(stat.value),
            }),
          ),
          leadsBySource,
          upcomingActivities,
          topDeals,
        };
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
  }

  private selectSingleCurrency(
    rows: NormalizedRecord[],
    preferredCurrency: string,
  ): NormalizedRecord[] {
    const preferred = preferredCurrency.trim().toUpperCase() || 'USD';
    return rows.filter(
      (row) => String(row.fields.currency ?? 'USD').toUpperCase() === preferred,
    );
  }

  private async loadModuleRecords(
    tx: TenantTransactionClient,
    tenantId: string,
    module: AnalyticsModule,
    ownerId?: string,
    minCreatedAt?: Date | null,
  ): Promise<{ rows: NormalizedRecord[]; truncated: boolean }> {
    const scopeFilter = {
      ...(ownerId ? { ownerId } : {}),
      ...(minCreatedAt ? { createdAt: { gte: minCreatedAt } } : {}),
    };
    const newestFirst = [{ createdAt: 'desc' as const }, { id: 'desc' as const }];
    const limit = 5_001;

    switch (module) {
      case 'LEADS': {
        const rows = await tx.lead.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: newestFirst,
          take: limit,
          select: {
            id: true,
            ownerId: true,
            leadStatus: true,
            leadSource: true,
            rating: true,
            industry: true,
            annualRevenue: true,
            noOfEmployees: true,
            createdAt: true,
            owner: { select: { name: true } },
          },
        });
        return {
          truncated: rows.length > 5_000,
          rows: rows.slice(0, 5_000).map((row) => ({
          id: row.id,
          ownerId: row.ownerId,
          ownerName: row.owner?.name ?? 'Unassigned',
          createdAt: row.createdAt,
          anchorDate: row.createdAt,
          fields: {
            id: 1,
            leadStatus: row.leadStatus,
            leadSource: row.leadSource ?? 'OTHER',
            rating: row.rating ?? 'UNRATED',
            industry: row.industry ?? 'Unspecified',
            annualRevenue: toNullableNumber(row.annualRevenue),
            noOfEmployees: toNullableNumber(row.noOfEmployees),
            owner: row.owner?.name ?? 'Unassigned',
            createdMonth: toMonthKey(row.createdAt),
          },
        })),
        };
      }
      case 'DEALS': {
        const rows = await tx.deal.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: newestFirst,
          take: limit,
          select: {
            id: true,
            ownerId: true,
            stage: true,
            valueCents: true,
            currency: true,
            expectedCloseAt: true,
            createdAt: true,
            owner: { select: { name: true } },
          },
        });
        return {
          truncated: rows.length > 5_000,
          rows: rows.slice(0, 5_000).map((row) => {
          const anchor = row.expectedCloseAt ?? row.createdAt;
          return {
            id: row.id,
            ownerId: row.ownerId,
            ownerName: row.owner?.name ?? 'Unassigned',
            createdAt: row.createdAt,
            anchorDate: anchor,
            fields: {
              id: 1,
              stage: row.stage,
              valueCents: storedToMajor(row.valueCents, row.currency),
              currency: row.currency,
              owner: row.owner?.name ?? 'Unassigned',
              createdMonth: toMonthKey(row.createdAt),
              closeMonth: toMonthKey(anchor),
            },
          };
        }),
        };
      }
      case 'CONTACTS': {
        const rows = await tx.contact.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: newestFirst,
          take: limit,
          select: {
            id: true,
            ownerId: true,
            status: true,
            department: true,
            createdAt: true,
            owner: { select: { name: true } },
          },
        });
        return {
          truncated: rows.length > 5_000,
          rows: rows.slice(0, 5_000).map((row) => ({
          id: row.id,
          ownerId: row.ownerId,
          ownerName: row.owner?.name ?? 'Unassigned',
          createdAt: row.createdAt,
          anchorDate: row.createdAt,
          fields: {
            id: 1,
            status: row.status,
            department: row.department ?? 'General',
            owner: row.owner?.name ?? 'Unassigned',
            createdMonth: toMonthKey(row.createdAt),
          },
        })),
        };
      }
      case 'ACCOUNTS': {
        const rows = await tx.account.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: newestFirst,
          take: limit,
          select: {
            id: true,
            ownerId: true,
            type: true,
            industry: true,
            annualRevenue: true,
            noOfEmployees: true,
            createdAt: true,
            owner: { select: { name: true } },
          },
        });
        return {
          truncated: rows.length > 5_000,
          rows: rows.slice(0, 5_000).map((row) => ({
          id: row.id,
          ownerId: row.ownerId,
          ownerName: row.owner?.name ?? 'Unassigned',
          createdAt: row.createdAt,
          anchorDate: row.createdAt,
          fields: {
            id: 1,
            type: row.type,
            industry: row.industry ?? 'Unspecified',
            annualRevenue: toNullableNumber(row.annualRevenue),
            noOfEmployees: toNullableNumber(row.noOfEmployees),
            owner: row.owner?.name ?? 'Unassigned',
            createdMonth: toMonthKey(row.createdAt),
          },
        })),
        };
      }
      case 'ACTIVITIES': {
        const rows = await tx.activity.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: newestFirst,
          take: limit,
          select: {
            id: true,
            ownerId: true,
            type: true,
            status: true,
            priority: true,
            durationMinutes: true,
            dueAt: true,
            startAt: true,
            createdAt: true,
            owner: { select: { name: true } },
          },
        });
        return {
          truncated: rows.length > 5_000,
          rows: rows.slice(0, 5_000).map((row) => {
          const anchor = row.dueAt ?? row.startAt ?? row.createdAt;
          return {
            id: row.id,
            ownerId: row.ownerId,
            ownerName: row.owner?.name ?? 'Unassigned',
            createdAt: row.createdAt,
            anchorDate: anchor,
            fields: {
              id: 1,
              type: row.type,
              status: row.status,
              priority: row.priority,
              durationMinutes: toNullableNumber(row.durationMinutes),
              owner: row.owner?.name ?? 'Unassigned',
              createdMonth: toMonthKey(row.createdAt),
            },
          };
        }),
        };
      }
      case 'CAMPAIGNS': {
        const rows = await tx.campaign.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: newestFirst,
          take: limit,
          select: {
            id: true,
            ownerId: true,
            type: true,
            status: true,
            budget: true,
            expectedRevenue: true,
            startDate: true,
            createdAt: true,
            owner: { select: { name: true } },
          },
        });
        return {
          truncated: rows.length > 5_000,
          rows: rows.slice(0, 5_000).map((row) => {
          const anchor = row.startDate ?? row.createdAt;
          return {
            id: row.id,
            ownerId: row.ownerId,
            ownerName: row.owner?.name ?? 'Unassigned',
            createdAt: row.createdAt,
            anchorDate: anchor,
            fields: {
              id: 1,
              type: row.type,
              status: row.status,
              budget: toNullableNumber(row.budget),
              expectedRevenue: toNullableNumber(row.expectedRevenue),
              owner: row.owner?.name ?? 'Unassigned',
              createdMonth: toMonthKey(row.createdAt),
            },
          };
        }),
        };
      }
    }
  }
}
