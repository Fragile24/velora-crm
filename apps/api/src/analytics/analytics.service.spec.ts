import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AnalyticsWidget } from '../generated/prisma/client.js';
import type { TenantDbService } from '../database/tenant-db.service.js';
import type {
  ActiveActor,
  TenantContextService,
} from '../tenancy/tenant-context.service.js';
import { SYSTEM_DASHBOARD_BLUEPRINTS } from './analytics.constants.js';
import { AnalyticsQueryEngineService } from './analytics-query-engine.service.js';
import {
  AnalyticsRepository,
  type DashboardWithCount,
  type DashboardWithWidgets,
} from './analytics.repository.js';
import { AnalyticsService } from './analytics.service.js';

function makeActor(overrides: Partial<ActiveActor> = {}): ActiveActor {
  return {
    userId: 'user-1',
    memberId: 'member-1',
    email: 'owner@velora.io',
    name: 'Alex Rivera',
    avatarUrl: null,
    preferredLocale: 'en',
    baseRole: 'MEMBER',
    status: 'ACTIVE',
    organizationRoleId: 'role-sales',
    roleName: 'Sales Rep',
    roleSlug: 'sales-rep',
    isSystemRole: false,
    permissions: ['analytics:read', 'analytics:manage'],
    ...overrides,
  };
}

function makeDashboard(
  overrides: Partial<DashboardWithWidgets> = {},
): DashboardWithWidgets {
  return {
    id: 'dash-1',
    tenantId: 'tenant-1',
    slug: 'org-overview',
    name: 'Org Overview',
    description: 'Executive summary',
    isSystem: true,
    isDefault: true,
    visibility: 'ALL_USERS',
    allowedRoleIds: [],
    starredByUserIds: [],
    defaultFilters: null,
    createdById: 'user-owner',
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    widgets: [],
    ...overrides,
  };
}

function makeWidget(
  id: string,
  module: AnalyticsWidget['module'],
): AnalyticsWidget {
  return {
    id,
    tenantId: 'tenant-1',
    dashboardId: 'dash-1',
    title: id,
    subtitle: null,
    type: 'KPI',
    style: 'BASIC',
    module,
    config: { aggregation: 'COUNT', unit: 'number' },
    colSpan: 3,
    position: 0,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
  };
}

describe('AnalyticsService', () => {
  it('filters dashboards according to visibility and role rules', async () => {
    const rows: DashboardWithCount[] = [
      { ...makeDashboard({ id: 'd-public', visibility: 'ALL_USERS', isSystem: false }), _count: { widgets: 3 } },
      { ...makeDashboard({ id: 'd-private-mine', visibility: 'ONLY_ME', isSystem: false, createdById: 'user-1' }), _count: { widgets: 2 } },
      { ...makeDashboard({ id: 'd-private-other', visibility: 'ONLY_ME', isSystem: false, createdById: 'user-2' }), _count: { widgets: 1 } },
      { ...makeDashboard({ id: 'd-custom-match', visibility: 'CUSTOM', isSystem: false, createdById: 'user-2', allowedRoleIds: ['role-sales'] }), _count: { widgets: 4 } },
      { ...makeDashboard({ id: 'd-custom-miss', visibility: 'CUSTOM', isSystem: false, createdById: 'user-2', allowedRoleIds: ['role-exec'] }), _count: { widgets: 2 } },
    ];

    const repo = {
      ensureSystemDashboards: vi.fn().mockResolvedValue(undefined),
      listDashboards: vi.fn().mockResolvedValue(rows),
    } as unknown as AnalyticsRepository;
    const engine = {} as AnalyticsQueryEngineService;

    const service = new AnalyticsService(repo, engine);
    const visible = await service.listDashboards(makeActor());

    expect(visible.map((d) => d.id)).toEqual([
      'd-public',
      'd-private-mine',
      'd-custom-match',
    ]);
  });

  it('prevents deleting system dashboards and validates dashboard names', async () => {
    const repo = {
      findDashboardById: vi.fn().mockResolvedValue(makeDashboard({ isSystem: true })),
      deleteDashboard: vi.fn(),
    } as unknown as AnalyticsRepository;
    const engine = {} as AnalyticsQueryEngineService;
    const service = new AnalyticsService(repo, engine);

    await expect(service.deleteDashboard('dash-1', makeActor())).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      service.createDashboard({ name: '   ' }, makeActor()),
    ).rejects.toThrow(BadRequestException);
  });

  it('toggles dashboard star for the active user', async () => {
    const initial = makeDashboard({ starredByUserIds: [] });
    const toggleStar = vi
      .fn()
      .mockResolvedValue({ ...initial, starredByUserIds: ['user-1'] });
    const repo = {
      findDashboardById: vi.fn().mockResolvedValue(initial),
      toggleStar,
    } as unknown as AnalyticsRepository;
    const engine = {} as AnalyticsQueryEngineService;
    const service = new AnalyticsService(repo, engine);

    const updated = await service.toggleStar('dash-1', makeActor());
    expect(updated.starred).toBe(true);
    expect(toggleStar).toHaveBeenCalledWith('dash-1', 'user-1');
  });

  it('prevents non-creator members from modifying or deleting another user dashboard', async () => {
    const existing = makeDashboard({
      isSystem: false,
      visibility: 'ALL_USERS',
      createdById: 'user-other',
    });
    const repo = {
      findDashboardById: vi.fn().mockResolvedValue(existing),
      updateDashboard: vi.fn(),
      deleteDashboard: vi.fn(),
    } as unknown as AnalyticsRepository;
    const service = new AnalyticsService(
      repo,
      {} as AnalyticsQueryEngineService,
    );

    const memberActor = makeActor({ userId: 'user-1', baseRole: 'MEMBER' });
    await expect(
      service.updateDashboard('dash-1', { name: 'Renamed' }, memberActor),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.deleteDashboard('dash-1', memberActor),
    ).rejects.toThrow(ForbiddenException);

    const adminActor = makeActor({ userId: 'user-admin', baseRole: 'ADMIN' });
    (repo.deleteDashboard as ReturnType<typeof vi.fn>).mockResolvedValue(
      undefined,
    );
    await expect(
      service.deleteDashboard('dash-1', adminActor),
    ).resolves.toBeUndefined();
  });

  it('hides marketing-metrics dashboard and CAMPAIGNS module when plan lacks campaigns', async () => {
    const marketingDashboard: DashboardWithCount = {
      ...makeDashboard({
        id: 'dash-mkt',
        slug: 'marketing-metrics',
        name: 'Marketing Metrics',
      }),
      _count: { widgets: 4 },
    };
    const overviewDashboard: DashboardWithCount = {
      ...makeDashboard({ id: 'dash-org', slug: 'org-overview' }),
      _count: { widgets: 2 },
    };
    const repo = {
      ensureSystemDashboards: vi.fn().mockResolvedValue(undefined),
      listDashboards: vi
        .fn()
        .mockResolvedValue([overviewDashboard, marketingDashboard]),
      findDashboardById: vi.fn().mockResolvedValue(marketingDashboard),
    } as unknown as AnalyticsRepository;
    const tenantContext = {
      get: vi.fn().mockReturnValue({ plan: 'FREE' }),
    } as unknown as TenantContextService;
    const service = new AnalyticsService(
      repo,
      {} as AnalyticsQueryEngineService,
      undefined,
      tenantContext,
    );

    const catalog = service.getCatalog();
    expect(Object.keys(catalog.modules)).not.toContain('CAMPAIGNS');

    const visible = await service.listDashboards(makeActor());
    expect(visible.map((d) => d.slug)).toEqual(['org-overview']);

    await expect(
      service.getDashboardDetail('dash-mkt', { dateRange: 'ALL_TIME' }, makeActor()),
    ).rejects.toThrow(NotFoundException);
  });

  it('filters catalog modules by actor read permissions', () => {
    const service = new AnalyticsService(
      {} as AnalyticsRepository,
      {} as AnalyticsQueryEngineService,
    );
    const actor = makeActor({ permissions: ['analytics:read', 'leads:read'] });

    const catalog = service.getCatalog(actor);
    expect(Object.keys(catalog.modules)).toEqual(['LEADS']);
  });

  it('filters unreadable module widgets out of detail and export computation', async () => {
    const dashboard = makeDashboard({
      isSystem: true,
      widgets: [makeWidget('w-leads', 'LEADS'), makeWidget('w-deals', 'DEALS')],
    });
    const repo = {
      ensureSystemDashboards: vi.fn().mockResolvedValue(undefined),
      findDashboardById: vi.fn().mockResolvedValue(dashboard),
    } as unknown as AnalyticsRepository;
    const computeWidgets = vi.fn().mockImplementation(
      async (widgets: AnalyticsWidget[]) =>
        new Map(
          widgets.map((widget) => [
            widget.id,
            { kind: 'KPI', value: 1, deltaPercent: null },
          ]),
        ),
    );
    const engine = { computeWidgets } as unknown as AnalyticsQueryEngineService;
    const service = new AnalyticsService(repo, engine);
    const actor = makeActor({ permissions: ['analytics:read', 'leads:read'] });

    const detail = await service.getDashboardDetail(
      'dash-1',
      { dateRange: 'ALL_TIME' },
      actor,
    );
    expect(detail.widgets.map((widget) => widget.id)).toEqual(['w-leads']);
    expect(detail.widgetCount).toBe(1);
    expect(
      computeWidgets.mock.calls[0][0].map((widget: AnalyticsWidget) => widget.id),
    ).toEqual(['w-leads']);

    computeWidgets.mockClear();
    const exported = await service.exportDashboard(
      'dash-1',
      { format: 'json' },
      actor,
    );
    const parsed = JSON.parse(exported.content) as {
      widgets: { id: string }[];
    };
    expect(parsed.widgets.map((widget) => widget.id)).toEqual(['w-leads']);
    expect(
      computeWidgets.mock.calls[0][0].map((widget: AnalyticsWidget) => widget.id),
    ).toEqual(['w-leads']);
  });

  it('forbids adding or updating widgets in modules the actor cannot read', async () => {
    const existing = makeDashboard({
      isSystem: true,
      widgets: [makeWidget('w-deals', 'DEALS')],
    });
    const addWidget = vi.fn();
    const updateWidget = vi.fn();
    const repo = {
      findDashboardById: vi.fn().mockResolvedValue(existing),
      addWidget,
      updateWidget,
    } as unknown as AnalyticsRepository;
    const service = new AnalyticsService(
      repo,
      {} as AnalyticsQueryEngineService,
    );
    const actor = makeActor({
      baseRole: 'ADMIN',
      permissions: ['analytics:read', 'analytics:manage', 'leads:read'],
    });

    await expect(
      service.addWidget(
        'dash-1',
        { title: 'Deals KPI', type: 'KPI', module: 'DEALS', config: {} },
        { dateRange: 'ALL_TIME' },
        actor,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(addWidget).not.toHaveBeenCalled();

    await expect(
      service.updateWidget(
        'dash-1',
        'w-deals',
        { title: 'Renamed' },
        { dateRange: 'ALL_TIME' },
        actor,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(updateWidget).not.toHaveBeenCalled();
  });
});

describe('AnalyticsRepository', () => {
  it('acquires an advisory lock before querying system dashboards', async () => {
    const executeRaw = vi.fn().mockResolvedValue(0);
    const findMany = vi.fn().mockResolvedValue(
      SYSTEM_DASHBOARD_BLUEPRINTS.map((blueprint) => ({
        slug: blueprint.slug,
      })),
    );
    const mockTx = {
      $executeRaw: executeRaw,
      analyticsDashboard: { findMany },
    };
    const tenantDb = {
      withTenant: vi.fn().mockImplementation(
        (fn: (tx: unknown, tenantId: string) => unknown) =>
          fn(mockTx, 'tenant-1'),
      ),
    } as unknown as TenantDbService;
    const repository = new AnalyticsRepository(tenantDb);

    await repository.ensureSystemDashboards();

    expect(executeRaw).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
      findMany.mock.invocationCallOrder[0],
    );
  });
});

describe('AnalyticsQueryEngineService', () => {
  it('computes KPI, Chart, Target Meter, Funnel, Comparator, Cohort, and Quadrant widgets from tenant records', async () => {
    const mockTx = {
      deal: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'd1',
            ownerId: 'u1',
            stage: 'WON',
            valueCents: 25000000,
            currency: 'USD',
            expectedCloseAt: new Date('2026-11-15T00:00:00Z'),
            createdAt: new Date('2026-11-01T00:00:00Z'),
            owner: { name: 'Alex Rivera' },
          },
          {
            id: 'd2',
            ownerId: 'u1',
            stage: 'PROPOSAL',
            valueCents: 15000000,
            currency: 'USD',
            expectedCloseAt: new Date('2026-12-15T00:00:00Z'),
            createdAt: new Date('2026-12-01T00:00:00Z'),
            owner: { name: 'Alex Rivera' },
          },
          {
            id: 'd3',
            ownerId: 'u2',
            stage: 'QUALIFIED',
            valueCents: 10000000,
            currency: 'USD',
            expectedCloseAt: new Date('2026-12-20T00:00:00Z'),
            createdAt: new Date('2026-12-02T00:00:00Z'),
            owner: { name: 'Maya Chen' },
          },
        ]),
      },
    };

    const tenantDb = {
      withTenant: vi
        .fn()
        .mockImplementation((fn: (tx: unknown, tenantId: string) => unknown) =>
          fn(mockTx, 'tenant-1'),
        ),
    } as unknown as TenantDbService;

    const engine = new AnalyticsQueryEngineService(tenantDb);

    const makeWidget = (
      id: string,
      type: AnalyticsWidget['type'],
      style: string,
      config: Record<string, unknown>,
    ): AnalyticsWidget => ({
      id,
      tenantId: 'tenant-1',
      dashboardId: 'dash-1',
      title: id,
      subtitle: null,
      type,
      style,
      module: 'DEALS',
      config: config as AnalyticsWidget['config'],
      colSpan: 6,
      position: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const widgets: AnalyticsWidget[] = [
      makeWidget('w-kpi', 'KPI', 'GROWTH', {
        aggregation: 'SUM',
        measureField: 'valueCents',
        unit: 'currency',
      }),
      makeWidget('w-chart', 'CHART', 'BAR', {
        aggregation: 'SUM',
        measureField: 'valueCents',
        groupBy: 'stage',
        unit: 'currency',
      }),
      makeWidget('w-target', 'TARGET_METER', 'DIAL_GAUGE', {
        aggregation: 'SUM',
        measureField: 'valueCents',
        filterField: 'stage',
        filterValues: ['WON'],
        targetValue: 500000,
        unit: 'currency',
      }),
      makeWidget('w-funnel', 'FUNNEL', 'STANDARD', {
        stageField: 'stage',
        measureField: 'valueCents',
        unit: 'currency',
      }),
      makeWidget('w-comp', 'COMPARATOR', 'PAIRED_BAR', {
        groupBy: 'owner',
        measureField: 'valueCents',
        unit: 'currency',
      }),
      makeWidget('w-cohort', 'COHORT', 'HEATMAP', { groupBy: 'stage' }),
      makeWidget('w-quad', 'QUADRANT', 'SCATTER', {
        groupBy: 'owner',
        measureField: 'valueCents',
      }),
    ];

    const computed = await engine.computeWidgets(widgets, {
      dateRange: 'ALL_TIME',
    });

    const kpi = computed.get('w-kpi');
    expect(kpi?.kind === 'KPI' && kpi.value).toBe(500000);

    const target = computed.get('w-target');
    expect(target?.kind === 'TARGET_METER' && target.percentage).toBe(50);
    expect(target?.kind === 'TARGET_METER' && target.status).toBe('AT_RISK');

    const funnel = computed.get('w-funnel');
    expect(funnel?.kind === 'FUNNEL' && funnel.stages.length).toBe(5);

    const comp = computed.get('w-comp');
    expect(comp?.kind === 'COMPARATOR' && comp.rows[0].label).toBe('Alex Rivera');
    expect(comp?.kind === 'COMPARATOR' && comp.rows[0].primaryValue).toBe(250000);
    expect(comp?.kind === 'COMPARATOR' && comp.rows[0].secondaryValue).toBe(150000);

    const cohort = computed.get('w-cohort');
    expect(cohort?.kind === 'COHORT' && cohort.rows.length).toBe(2);

    const quad = computed.get('w-quad');
    expect(quad?.kind === 'QUADRANT' && quad.points.length).toBe(2);
    expect(quad?.kind === 'QUADRANT' && quad.points[0].quadrant).toBe('TOP_RIGHT');
  });

  it('returns null deltaPercent for ALL_TIME KPI, ignores null values in AVG, and ratios LEADS comparator primary/secondary', async () => {
    const mockTx = {
      lead: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'l1',
            ownerId: 'u1',
            leadStatus: 'CONVERTED',
            leadSource: 'WEB',
            rating: 'HOT',
            industry: 'SaaS',
            annualRevenue: 200,
            noOfEmployees: null,
            createdAt: new Date('2026-12-01T00:00:00Z'),
            owner: { name: 'Alex Rivera' },
          },
          {
            id: 'l2',
            ownerId: 'u1',
            leadStatus: 'LOST',
            leadSource: 'WEB',
            rating: 'WARM',
            industry: 'SaaS',
            annualRevenue: null,
            noOfEmployees: null,
            createdAt: new Date('2026-12-02T00:00:00Z'),
            owner: { name: 'Alex Rivera' },
          },
        ]),
      },
    };
    const tenantDb = {
      withTenant: vi
        .fn()
        .mockImplementation((fn: (tx: unknown, tenantId: string) => unknown) =>
          fn(mockTx, 'tenant-1'),
        ),
    } as unknown as TenantDbService;
    const engine = new AnalyticsQueryEngineService(tenantDb);

    const makeLeadWidget = (
      id: string,
      type: AnalyticsWidget['type'],
      style: string,
      config: Record<string, unknown>,
    ): AnalyticsWidget => ({
      id,
      tenantId: 'tenant-1',
      dashboardId: 'dash-1',
      title: id,
      subtitle: null,
      type,
      style,
      module: 'LEADS',
      config: config as AnalyticsWidget['config'],
      colSpan: 6,
      position: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const computed = await engine.computeWidgets(
      [
        makeLeadWidget('w-avg', 'KPI', 'BASIC', {
          aggregation: 'AVG',
          measureField: 'annualRevenue',
          unit: 'currency',
        }),
        makeLeadWidget('w-comp-leads', 'COMPARATOR', 'PAIRED_BAR', {
          groupBy: 'owner',
          unit: 'number',
        }),
      ],
      { dateRange: 'ALL_TIME' },
    );

    const kpi = computed.get('w-avg');
    expect(kpi?.kind === 'KPI' && kpi.deltaPercent).toBeNull();
    expect(kpi?.kind === 'KPI' && kpi.value).toBe(200);

    const comp = computed.get('w-comp-leads');
    expect(comp?.kind === 'COMPARATOR' && comp.rows[0].primaryValue).toBe(1);
    expect(comp?.kind === 'COMPARATOR' && comp.rows[0].secondaryValue).toBe(2);
    expect(comp?.kind === 'COMPARATOR' && comp.rows[0].ratioPercent).toBe(50);
  });
});
