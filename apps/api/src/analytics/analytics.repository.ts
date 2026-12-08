import { Injectable } from '@nestjs/common';
import type {
  AnalyticsDashboard,
  AnalyticsWidget,
  Prisma,
} from '../generated/prisma/client.js';
import { TenantDbService } from '../database/tenant-db.service.js';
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
      const existing = await tx.analyticsDashboard.findMany({
        where: { tenantId, isSystem: true },
        select: { slug: true },
      });
      const existingSlugs = new Set(existing.map((row) => row.slug));

      for (const blueprint of SYSTEM_DASHBOARD_BLUEPRINTS) {
        if (existingSlugs.has(blueprint.slug)) continue;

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

  createDashboard(data: {
    name: string;
    slug: string;
    description: string | null;
    visibility: AnalyticsDashboard['visibility'];
    allowedRoleIds: string[];
    createdById: string | null;
  }): Promise<DashboardWithWidgets> {
    return this.tenantDb.withTenant((tx, tenantId) =>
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
      }),
    );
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
  ): Promise<DashboardWithWidgets> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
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

      const full = await tx.analyticsDashboard.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          widgets: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] },
        },
      });
      return full;
    });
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
      const count = await tx.analyticsWidget.count({
        where: { tenantId, dashboardId },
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
          position: count,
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
      const result = await tx.analyticsWidget.deleteMany({
        where: { id: widgetId, dashboardId, tenantId },
      });
      return result.count;
    });
  }

  reorderWidgets(dashboardId: string, widgetIds: string[]): Promise<void> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await Promise.all(
        widgetIds.map((widgetId, index) =>
          tx.analyticsWidget.updateMany({
            where: { id: widgetId, dashboardId, tenantId },
            data: { position: index },
          }),
        ),
      );
    });
  }
}
