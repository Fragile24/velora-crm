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

    const datasetByModule = await this.tenantDb.withTenant(
      async (tx, tenantId) => {
        const entries = await Promise.all(
          uniqueModules.map(async (mod) => {
            const rows = await this.loadModuleRecords(
              tx,
              tenantId,
              mod,
              filters.ownerId,
              minCreatedAt,
            );
            return [mod, rows] as const;
          }),
        );
        return new Map<AnalyticsModule, NormalizedRecord[]>(entries);
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
    const results = new Map<string, ComputedWidgetData>();

    for (const widget of widgets) {
      let allRows = datasetByModule.get(widget.module) ?? [];
      const config = (widget.config ?? {}) as WidgetConfig;
      if (
        widget.module === 'DEALS' &&
        config.groupBy !== 'currency' &&
        config.filterField !== 'currency'
      ) {
        allRows = this.selectSingleCurrency(allRows);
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

      results.set(
        widget.id,
        evaluateWidgetData(widget, config, currentRows, previousRows),
      );
    }

    return results;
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
      const [fetchedDeals, leads, activities] = await Promise.all([
        access.canReadDeals
          ? tx.deal.findMany({
              where: { tenantId },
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
              take: 5_000,
            })
          : Promise.resolve([]),
        access.canReadLeads
          ? tx.lead.findMany({
              where: { tenantId },
              select: {
                id: true,
                rating: true,
                leadSource: true,
              },
              take: 10_000,
            })
          : Promise.resolve([]),
        access.canReadActivities
          ? tx.activity.findMany({
              where: { tenantId },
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
              orderBy: [{ dueAt: 'asc' }, { startAt: 'asc' }, { createdAt: 'desc' }],
              take: 5_000,
            })
          : Promise.resolve([]),
      ]);
      const dealCurrencies = new Set(
        fetchedDeals.map((deal) => deal.currency.toUpperCase()),
      );
      const preferredCurrency = dealCurrencies.has('USD')
        ? 'USD'
        : (Array.from(dealCurrencies)[0] ?? 'USD');
      const deals = fetchedDeals.filter(
        (deal) => deal.currency.toUpperCase() === preferredCurrency,
      );

      const openStages = new Set(['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION']);
      let openPipelineValue = 0;
      let closedWonValue = 0;
      let openDealsCount = 0;
      let wonCount = 0;
      let lostCount = 0;

      const stageStats = new Map<string, { count: number; value: number }>();
      for (const stage of [...DEAL_FUNNEL_ORDER, 'LOST']) {
        stageStats.set(stage, { count: 0, value: 0 });
      }

      for (const deal of deals) {
        const value = storedToMajor(deal.valueCents, deal.currency);
        const entry = stageStats.get(deal.stage) ?? { count: 0, value: 0 };
        entry.count += 1;
        entry.value += value;
        stageStats.set(deal.stage, entry);

        if (openStages.has(deal.stage)) {
          openPipelineValue += value;
          openDealsCount += 1;
        } else if (deal.stage === 'WON') {
          closedWonValue += value;
          wonCount += 1;
        } else if (deal.stage === 'LOST') {
          lostCount += 1;
        }
      }

      const closedTotal = wonCount + lostCount;
      const winRatePercent =
        closedTotal > 0 ? Math.round((wonCount / closedTotal) * 100) : 0;

      const sourceCounts = new Map<string, number>();
      let hotLeadsCount = 0;
      for (const lead of leads) {
        if (lead.rating === 'HOT') hotLeadsCount += 1;
        const key = lead.leadSource ?? 'OTHER';
        sourceCounts.set(key, (sourceCounts.get(key) ?? 0) + 1);
      }

      const leadsBySource = Array.from(sourceCounts.entries())
        .map(([source, count]) => ({
          source,
          label: formatEnumLabel(source),
          count,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

      const openStatuses = new Set(['NOT_STARTED', 'IN_PROGRESS', 'WAITING']);
      let openTasksCount = 0;
      let upcomingMeetingsCount = 0;
      const upcomingActivities: HomeAnalyticsDto['upcomingActivities'] = [];

      for (const activity of activities) {
        const isOpen = openStatuses.has(activity.status);
        if (isOpen && activity.type === 'TASK') openTasksCount += 1;
        if (isOpen && activity.type === 'MEETING') upcomingMeetingsCount += 1;
        if (isOpen && upcomingActivities.length < 6) {
          const dt = activity.dueAt ?? activity.startAt;
          upcomingActivities.push({
            id: activity.id,
            type: activity.type,
            subject: activity.subject,
            priority: activity.priority,
            status: activity.status,
            dueOrStartAt: dt ? dt.toISOString() : null,
            ownerName: activity.owner?.name ?? null,
          });
        }
      }

      const topDeals = deals
        .filter((deal) => openStages.has(deal.stage))
        .slice(0, 6)
        .map((deal) => ({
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
        kpis: {
          openPipelineValue: Math.round(openPipelineValue),
          closedWonValue: Math.round(closedWonValue),
          openDealsCount,
          winRatePercent,
          totalLeads: leads.length,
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

  private selectSingleCurrency(rows: NormalizedRecord[]): NormalizedRecord[] {
    const currencies = new Set(
      rows
        .map((row) => String(row.fields.currency ?? 'USD').toUpperCase())
        .filter(Boolean),
    );
    if (currencies.size <= 1) return rows;
    const preferred = currencies.has('USD') ? 'USD' : Array.from(currencies)[0];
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
  ): Promise<NormalizedRecord[]> {
    const scopeFilter = {
      ...(ownerId ? { ownerId } : {}),
      ...(minCreatedAt ? { createdAt: { gte: minCreatedAt } } : {}),
    };

    switch (module) {
      case 'LEADS': {
        const rows = await tx.lead.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: { id: 'asc' },
          take: 5_000,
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
        return rows.map((row) => ({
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
        }));
      }
      case 'DEALS': {
        const rows = await tx.deal.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: { id: 'asc' },
          take: 5_000,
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
        return rows.map((row) => {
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
        });
      }
      case 'CONTACTS': {
        const rows = await tx.contact.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: { id: 'asc' },
          take: 5_000,
          select: {
            id: true,
            ownerId: true,
            status: true,
            department: true,
            createdAt: true,
            owner: { select: { name: true } },
          },
        });
        return rows.map((row) => ({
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
        }));
      }
      case 'ACCOUNTS': {
        const rows = await tx.account.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: { id: 'asc' },
          take: 5_000,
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
        return rows.map((row) => ({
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
        }));
      }
      case 'ACTIVITIES': {
        const rows = await tx.activity.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: { id: 'asc' },
          take: 5_000,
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
        return rows.map((row) => {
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
        });
      }
      case 'CAMPAIGNS': {
        const rows = await tx.campaign.findMany({
          where: { tenantId, ...scopeFilter },
          orderBy: { id: 'asc' },
          take: 5_000,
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
        return rows.map((row) => {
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
        });
      }
    }
  }
}
