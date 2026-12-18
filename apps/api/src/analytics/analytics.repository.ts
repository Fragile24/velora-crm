import { BadRequestException, Injectable } from '@nestjs/common';
import type {
  AnalyticsDashboard,
  AnalyticsWidget,
  Prisma,
} from '../generated/prisma/client.js';
import { isPrismaUniqueConstraintError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import { SYSTEM_DASHBOARD_BLUEPRINTS } from './analytics.constants.js';

export type DashboardWithWidgets = AnalyticsDashboard & {
  widgets: AnalyticsWidget[];
};

export type DashboardWithCount = AnalyticsDashboard & {
  _count: { widgets: number };
};

@Injectable()
export class AnalyticsRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  async ensureSystemDashboards(): Promise<void> {
    await this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('analytics_sys_dash:' || ${tenantId}))`;
      const existing = await tx.analyticsDashboard.findMany({
        where: { tenantId, isSystem: true },
        select: { slug: true },
      });
      const existingSlugs = new Set(existing.map((row) => row.slug));

      const runSql = async (sql: string): Promise<void> => {
        const client = tx as {
          $executeRawUnsafe?: (query: string) => Promise<unknown>;
          $executeRaw: (
            strings: TemplateStringsArray,
            ...values: unknown[]
          ) => Promise<unknown>;
        };
        if (typeof client.$executeRawUnsafe === 'function') {
          await client.$executeRawUnsafe(sql);
          return;
        }
        const strings = Object.assign([sql], { raw: [sql] }) as unknown as TemplateStringsArray;
        await client.$executeRaw(strings);
      };

      for (const blueprint of SYSTEM_DASHBOARD_BLUEPRINTS) {
        if (existingSlugs.has(blueprint.slug)) continue;

        await runSql('SAVEPOINT ensure_system_dashboard');
        try {
          const created = await tx.analyticsDashboard.create({
            data: {
              tenantId,
              slug: blueprint.slug,
              name: blueprint.name,
              description: blueprint.description,
              isSystem: true,
              isDefault: blueprint.isDefault,
              visibility: 'ALL_USERS',
            },
          });

          await tx.analyticsWidget.createMany({
            data: blueprint.widgets.map((widget, position) => ({
              tenantId,
              dashboardId: created.id,
              title: widget.title,
              subtitle: widget.subtitle,
              type: widget.type,
              style: widget.style,
              module: widget.module,
              config: widget.config as Prisma.InputJsonValue,
              colSpan: widget.colSpan,
              position,
            })),
          });
          await runSql('RELEASE SAVEPOINT ensure_system_dashboard');
        } catch (error) {
          await runSql('ROLLBACK TO SAVEPOINT ensure_system_dashboard');
          await runSql('RELEASE SAVEPOINT ensure_system_dashboard');
          if (!isPrismaUniqueConstraintError(error)) {
            throw error;
          }
        }
      }
    });
  }

  listDashboards(): Promise<DashboardWithCount[]> {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.analyticsDashboard.findMany({
        where: { tenantId },
        include: { _count: { select: { widgets: true } } },
        orderBy: [{ isDefault: 'desc' }, { isSystem: 'desc' }, { createdAt: 'asc' }],
      }),
    );
  }

  findDashboardById(id: string): Promise<DashboardWithWidgets | null> {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.analyticsDashboard.findFirst({
        where: { id, tenantId },
        include: {
          widgets: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] },
        },
      }),
    );
  }

  createDashboard(
    data: {
      name: string;
      slug: string;
      description: string | null;
      visibility: AnalyticsDashboard['visibility'];
      allowedRoleIds: string[];
      createdById: string | null;
    },
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ): Promise<DashboardWithWidgets> {
    const run = (tx: TenantTransactionClient, tenantId: string) =>
      tx.analyticsDashboard.create({
        data: {
          tenantId,
          name: data.name,
          slug: data.slug,
          description: data.description,
          visibility: data.visibility,
          allowedRoleIds: data.allowedRoleIds,
          createdById: data.createdById,
          isSystem: false,
          isDefault: false,
        },
        include: { widgets: true },
      });
    return outerTx && outerTenantId
      ? run(outerTx, outerTenantId)
      : this.tenantDb.withTenant(run);
  }

  async validateRoleIdsInTenant(roleIds: string[]): Promise<void> {
    if (roleIds.length === 0) return;
    await this.tenantDb.withTenant(async (tx, tenantId) => {
      const found = await tx.organizationRole.findMany({
        where: { tenantId, id: { in: roleIds } },
        select: { id: true },
      });
      if (found.length !== roleIds.length) {
        throw new BadRequestException(
          'One or more allowedRoleIds do not belong to this workspace',
        );
      }
    });
  }

  toggleStar(id: string, userId: string): Promise<DashboardWithWidgets | null> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('analytics_dashboard:' || ${id}))`;
      const existing = await tx.analyticsDashboard.findFirst({
        where: { id, tenantId },
        select: { id: true, starredByUserIds: true },
      });
      if (!existing) return null;

      const starredSet = new Set(existing.starredByUserIds);
      if (starredSet.has(userId)) {
        starredSet.delete(userId);
      } else {
        starredSet.add(userId);
      }

      return tx.analyticsDashboard.update({
        where: { id },
        data: { starredByUserIds: Array.from(starredSet) },
        include: {
          widgets: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] },
        },
      });
    });
  }

  updateDashboard(
    id: string,
    data: Prisma.AnalyticsDashboardUpdateInput,
  ): Promise<DashboardWithWidgets> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (data.isDefault === true) {
        await tx.analyticsDashboard.updateMany({
          where: { tenantId, isDefault: true, NOT: { id } },
          data: { isDefault: false },
        });
      }
      return tx.analyticsDashboard.update({
        where: { id },
        data,
        include: {
          widgets: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] },
        },
      });
    });
  }

  deleteDashboard(id: string): Promise<void> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.analyticsDashboard.deleteMany({
        where: { id, tenantId },
      });
    });
  }

  cloneDashboard(
    source: DashboardWithWidgets,
    target: {
      name: string;
      slug: string;
      createdById: string | null;
    },
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ): Promise<DashboardWithWidgets> {
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
      const created = await tx.analyticsDashboard.create({
        data: {
          tenantId,
          name: target.name,
          slug: target.slug,
          description: source.description,
          visibility: 'ALL_USERS',
          isSystem: false,
          isDefault: false,
          createdById: target.createdById,
        },
      });

      if (source.widgets.length > 0) {
        await tx.analyticsWidget.createMany({
          data: source.widgets.map((widget, position) => ({
            tenantId,
            dashboardId: created.id,
            title: widget.title,
            subtitle: widget.subtitle,
            type: widget.type,
            style: widget.style,
            module: widget.module,
            config: widget.config as Prisma.InputJsonValue,
            colSpan: widget.colSpan,
            position,
          })),
        });
      }

      return tx.analyticsDashboard.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          widgets: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] },
        },
      });
    };
    return outerTx && outerTenantId
      ? run(outerTx, outerTenantId)
      : this.tenantDb.withTenant(run);
  }

  addWidget(
    dashboardId: string,
    data: {
      title: string;
      subtitle: string | null;
      type: AnalyticsWidget['type'];
      style: string;
      module: AnalyticsWidget['module'];
      config: Prisma.InputJsonValue;
      colSpan: number;
    },
  ): Promise<AnalyticsWidget> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('analytics_widgets:' || ${dashboardId}))`;
      const count = await tx.analyticsWidget.count({
        where: { tenantId, dashboardId },
      });
      if (count >= 30) {
        throw new BadRequestException(
          'Dashboards can have at most 30 components',
        );
      }
      const maxPosition = await tx.analyticsWidget.aggregate({
        where: { tenantId, dashboardId },
        _max: { position: true },
      });
      return tx.analyticsWidget.create({
        data: {
          tenantId,
          dashboardId,
          title: data.title,
          subtitle: data.subtitle,
          type: data.type,
          style: data.style,
          module: data.module,
          config: data.config,
          colSpan: data.colSpan,
          position: (maxPosition._max.position ?? -1) + 1,
        },
      });
    });
  }

  updateWidget(
    dashboardId: string,
    widgetId: string,
    data: Prisma.AnalyticsWidgetUpdateInput,
  ): Promise<AnalyticsWidget | null> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('analytics_widgets:' || ${dashboardId}))`;
      const existing = await tx.analyticsWidget.findFirst({
        where: { id: widgetId, dashboardId, tenantId },
        select: { id: true },
      });
      if (!existing) return null;
      return tx.analyticsWidget.update({
        where: { id: widgetId },
        data,
      });
    });
  }

  deleteWidget(dashboardId: string, widgetId: string): Promise<number> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('analytics_widgets:' || ${dashboardId}))`;
      const result = await tx.analyticsWidget.deleteMany({
        where: { id: widgetId, dashboardId, tenantId },
      });
      return result.count;
    });
  }

  reorderWidgets(dashboardId: string, widgetIds: string[]): Promise<void> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('analytics_widgets:' || ${dashboardId}))`;
      const uniqueIds = Array.from(new Set(widgetIds));
      if (uniqueIds.length !== widgetIds.length) {
        throw new BadRequestException('widgetIds must not contain duplicates');
      }
      const existing = await tx.analyticsWidget.findMany({
        where: { dashboardId, tenantId },
        select: { id: true },
      });
      const existingSet = new Set(existing.map((row) => row.id));
      for (const widgetId of uniqueIds) {
        if (!existingSet.has(widgetId)) {
          throw new BadRequestException(
            'All widgetIds must belong to this dashboard',
          );
        }
      }
      await Promise.all(
        uniqueIds.map((widgetId, index) =>
          tx.analyticsWidget.updateMany({
            where: { id: widgetId, dashboardId, tenantId },
            data: { position: index },
          }),
        ),
      );
    });
  }
}
