import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { buildCsv } from '../common/export/csv.util.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import {
  DATE_RANGE_OPTIONS,
  MODULE_CATALOG,
  VALID_COL_SPANS,
  WIDGET_STYLE_CATALOG,
  type WidgetConfig,
} from './analytics.constants.js';
import { AnalyticsQueryEngineService } from './analytics-query-engine.service.js';
import {
  AnalyticsRepository,
  type DashboardWithCount,
  type DashboardWithWidgets,
} from './analytics.repository.js';
import {
  validateCreateDashboard,
  validateWidgetPayload,
  type AnalyticsDashboardDetailDto,
  type AnalyticsDashboardSummaryDto,
  type AnalyticsFilterInput,
  type CreateDashboardDto,
  type CreateWidgetDto,
  type ExportDashboardDto,
  type HomeAnalyticsDto,
  type ReorderWidgetsDto,
  type UpdateDashboardDto,
  type UpdateWidgetDto,
} from './dto/analytics.dto.js';

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'dashboard';
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly repository: AnalyticsRepository,
    private readonly queryEngine: AnalyticsQueryEngineService,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
  ) {}

  getCatalog() {
    return {
      dateRanges: DATE_RANGE_OPTIONS,
      modules: MODULE_CATALOG,
      widgetTypes: WIDGET_STYLE_CATALOG,
      colSpans: VALID_COL_SPANS,
    };
  }

  getHomeAnalytics(): Promise<HomeAnalyticsDto> {
    return this.queryEngine.computeHomeAnalytics();
  }

  async listDashboards(
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardSummaryDto[]> {
    await this.repository.ensureSystemDashboards();
    const all = await this.repository.listDashboards();
    return all
      .filter((dashboard) => this.canViewDashboard(dashboard, actor))
      .map((dashboard) => this.toSummaryDto(dashboard, actor.userId));
  }

  async getDashboardDetail(
    id: string,
    filters: AnalyticsFilterInput,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    await this.repository.ensureSystemDashboards();
    const dashboard = await this.repository.findDashboardById(id);
    if (!dashboard || !this.canViewDashboard(dashboard, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    return this.buildDetailDto(dashboard, filters, actor.userId);
  }

  async createDashboard(
    raw: CreateDashboardDto,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    const validated = validateCreateDashboard(raw);
    if (validated.visibility === 'CUSTOM') {
      this.entitlements?.assertFeature('dashboardRoleVisibility');
    }
    const slug = `${slugify(validated.name)}-${randomBytes(3).toString('hex')}`;
    const persist = async () => {
      await this.entitlements?.assertCustomDashboardCapacity();
      return this.repository.createDashboard({
        ...validated,
        slug,
        createdById: actor.userId,
      });
    };
    const created =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('dashboards', persist)
        : await persist();
    return this.buildDetailDto(created, { dateRange: 'ALL_TIME' }, actor.userId);
  }

  async updateDashboard(
    id: string,
    raw: UpdateDashboardDto,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    const existing = await this.repository.findDashboardById(id);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    if (existing.isSystem && (raw.visibility || raw.allowedRoleIds)) {
      throw new ForbiddenException(
        'Visibility of system-defined dashboards cannot be changed',
      );
    }

    const update: Prisma.AnalyticsDashboardUpdateInput = {};
    if (raw.name !== undefined) {
      const name = raw.name.trim();
      if (!name || name.length > 100) {
        throw new BadRequestException(
          'Dashboard name must be between 1 and 100 characters',
        );
      }
      update.name = name;
    }
    if (raw.description !== undefined) {
      update.description = raw.description?.trim()
        ? raw.description.trim().slice(0, 500)
        : null;
    }
    if (raw.visibility !== undefined && !existing.isSystem) {
      if (raw.visibility === 'CUSTOM') {
        this.entitlements?.assertFeature('dashboardRoleVisibility');
      }
      update.visibility = raw.visibility;
    }
    if (raw.allowedRoleIds !== undefined && !existing.isSystem) {
      const cleanedRoles = raw.allowedRoleIds.filter(Boolean);
      if (cleanedRoles.length > 0 || existing.visibility === 'CUSTOM') {
        this.entitlements?.assertFeature('dashboardRoleVisibility');
      }
      update.allowedRoleIds = cleanedRoles;
    }
    if (raw.isDefault !== undefined) {
      update.isDefault = Boolean(raw.isDefault);
    }

    const updated = await this.repository.updateDashboard(id, update);
    return this.buildDetailDto(updated, { dateRange: 'ALL_TIME' }, actor.userId);
  }

  async deleteDashboard(id: string, actor: ActiveActor): Promise<void> {
    const existing = await this.repository.findDashboardById(id);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    if (existing.isSystem) {
      throw new ForbiddenException(
        'System-defined dashboards cannot be deleted; clone to customize or remove widgets instead',
      );
    }
    await this.repository.deleteDashboard(id);
  }

  async toggleStar(
    id: string,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardSummaryDto> {
    const existing = await this.repository.findDashboardById(id);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }

    const starredSet = new Set(existing.starredByUserIds);
    if (starredSet.has(actor.userId)) {
      starredSet.delete(actor.userId);
    } else {
      starredSet.add(actor.userId);
    }

    const updated = await this.repository.updateDashboard(id, {
      starredByUserIds: Array.from(starredSet),
    });

    return {
      id: updated.id,
      slug: updated.slug,
      name: updated.name,
      description: updated.description,
      isSystem: updated.isSystem,
      isDefault: updated.isDefault,
      visibility: updated.visibility,
      allowedRoleIds: updated.allowedRoleIds,
      starred: updated.starredByUserIds.includes(actor.userId),
      widgetCount: updated.widgets.length,
      createdById: updated.createdById,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async cloneDashboard(
    id: string,
    actor: ActiveActor,
    customName?: string,
  ): Promise<AnalyticsDashboardDetailDto> {
    const source = await this.repository.findDashboardById(id);
    if (!source || !this.canViewDashboard(source, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    const name = customName?.trim() || `${source.name} (Copy)`;
    const slug = `${slugify(name)}-${randomBytes(3).toString('hex')}`;
    const persist = async () => {
      await this.entitlements?.assertCustomDashboardCapacity();
      return this.repository.cloneDashboard(source, {
        name: name.slice(0, 100),
        slug,
        createdById: actor.userId,
      });
    };
    const cloned =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('dashboards', persist)
        : await persist();
    return this.buildDetailDto(cloned, { dateRange: 'ALL_TIME' }, actor.userId);
  }

  async addWidget(
    dashboardId: string,
    raw: CreateWidgetDto,
    filters: AnalyticsFilterInput,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    const existing = await this.repository.findDashboardById(dashboardId);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    const validated = validateWidgetPayload(raw);
    await this.repository.addWidget(dashboardId, {
      ...validated,
      config: validated.config as Prisma.InputJsonValue,
    });
    const refreshed = await this.repository.findDashboardById(dashboardId);
    if (!refreshed) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    return this.buildDetailDto(refreshed, filters, actor.userId);
  }

  async updateWidget(
    dashboardId: string,
    widgetId: string,
    raw: UpdateWidgetDto,
    filters: AnalyticsFilterInput,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    const existing = await this.repository.findDashboardById(dashboardId);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    const current = existing.widgets.find((item) => item.id === widgetId);
    if (!current) {
      throw new NotFoundException('Dashboard component not found');
    }

    const merged = validateWidgetPayload({
      title: raw.title ?? current.title,
      subtitle: raw.subtitle !== undefined ? raw.subtitle : current.subtitle,
      type: raw.type ?? current.type,
      style: raw.style ?? current.style,
      module: raw.module ?? current.module,
      config: raw.config ?? (current.config as WidgetConfig),
      colSpan: raw.colSpan ?? current.colSpan,
    });

    const updated = await this.repository.updateWidget(dashboardId, widgetId, {
      title: merged.title,
      subtitle: merged.subtitle,
      type: merged.type,
      style: merged.style,
      module: merged.module,
      config: merged.config as Prisma.InputJsonValue,
      colSpan: merged.colSpan,
    });
    if (!updated) {
      throw new NotFoundException('Dashboard component not found');
    }

    const refreshed = await this.repository.findDashboardById(dashboardId);
    if (!refreshed) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    return this.buildDetailDto(refreshed, filters, actor.userId);
  }

  async deleteWidget(
    dashboardId: string,
    widgetId: string,
    actor: ActiveActor,
  ): Promise<void> {
    const existing = await this.repository.findDashboardById(dashboardId);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    const deleted = await this.repository.deleteWidget(dashboardId, widgetId);
    if (deleted === 0) {
      throw new NotFoundException('Dashboard component not found');
    }
  }

  async reorderWidgets(
    dashboardId: string,
    body: ReorderWidgetsDto,
    filters: AnalyticsFilterInput,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    if (!Array.isArray(body.widgetIds) || body.widgetIds.length === 0) {
      throw new BadRequestException('widgetIds must be a non-empty array');
    }
    const existing = await this.repository.findDashboardById(dashboardId);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    await this.repository.reorderWidgets(dashboardId, body.widgetIds);
    const refreshed = await this.repository.findDashboardById(dashboardId);
    if (!refreshed) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    return this.buildDetailDto(refreshed, filters, actor.userId);
  }

  async exportDashboard(
    dashboardId: string,
    dto: ExportDashboardDto,
    actor: ActiveActor,
  ): Promise<{ filename: string; contentType: string; content: string }> {
    const filters: AnalyticsFilterInput = {
      dateRange: dto.dateRange ?? 'ALL_TIME',
      ...(dto.ownerId ? { ownerId: dto.ownerId } : {}),
    };
    const detail = await this.getDashboardDetail(dashboardId, filters, actor);
    const format = dto.format === 'json' ? 'json' : 'csv';

    if (format === 'json') {
      return {
        filename: `${detail.slug}-analytics.json`,
        contentType: 'application/json; charset=utf-8',
        content: JSON.stringify(detail, null, 2),
      };
    }

    const flatRows: {
      widget: string;
      type: string;
      module: string;
      segment: string;
      metricValue: number | string;
      secondaryValue: number | string;
    }[] = [];

    for (const widget of detail.widgets) {
      const data = widget.data;
      if (data.kind === 'KPI') {
        flatRows.push({
          widget: widget.title,
          type: widget.type,
          module: widget.module,
          segment: 'Total',
          metricValue: data.value,
          secondaryValue:
            data.deltaPercent !== null ? `${data.deltaPercent}%` : '',
        });
      } else if (data.kind === 'CHART') {
        for (const point of data.series) {
          flatRows.push({
            widget: widget.title,
            type: widget.type,
            module: widget.module,
            segment: point.label,
            metricValue: point.value,
            secondaryValue: point.count,
          });
        }
      } else if (data.kind === 'TARGET_METER') {
        flatRows.push({
          widget: widget.title,
          type: widget.type,
          module: widget.module,
          segment: data.status,
          metricValue: data.actual,
          secondaryValue: `${data.percentage}% of ${data.target}`,
        });
      } else if (data.kind === 'FUNNEL') {
        for (const stage of data.stages) {
          flatRows.push({
            widget: widget.title,
            type: widget.type,
            module: widget.module,
            segment: stage.label,
            metricValue: stage.count,
            secondaryValue: stage.value,
          });
        }
      } else if (data.kind === 'COMPARATOR') {
        for (const row of data.rows) {
          flatRows.push({
            widget: widget.title,
            type: widget.type,
            module: widget.module,
            segment: row.label,
            metricValue: row.primaryValue,
            secondaryValue: row.secondaryValue,
          });
        }
      } else if (data.kind === 'COHORT') {
        for (const row of data.rows) {
          flatRows.push({
            widget: widget.title,
            type: widget.type,
            module: widget.module,
            segment: row.cohort,
            metricValue: row.total,
            secondaryValue: row.cells
              .map((c) => `${c.key}:${c.count}`)
              .join(' | '),
          });
        }
      } else if (data.kind === 'QUADRANT') {
        for (const point of data.points) {
          flatRows.push({
            widget: widget.title,
            type: widget.type,
            module: widget.module,
            segment: point.label,
            metricValue: point.y,
            secondaryValue: `${point.x} (${point.quadrant})`,
          });
        }
      }
    }

    const csv = buildCsv(flatRows, [
      { key: 'widget', label: 'Component', getValue: (r) => r.widget },
      { key: 'type', label: 'Type', getValue: (r) => r.type },
      { key: 'module', label: 'Module', getValue: (r) => r.module },
      { key: 'segment', label: 'Segment', getValue: (r) => r.segment },
      { key: 'metricValue', label: 'Value', getValue: (r) => r.metricValue },
      {
        key: 'secondaryValue',
        label: 'Comparison / Detail',
        getValue: (r) => r.secondaryValue,
      },
    ]);

    return {
      filename: `${detail.slug}-analytics.csv`,
      contentType: 'text/csv; charset=utf-8',
      content: csv,
    };
  }

  private canViewDashboard(
    dashboard: Pick<
      DashboardWithWidgets,
      'visibility' | 'createdById' | 'allowedRoleIds' | 'isSystem'
    >,
    actor: ActiveActor,
  ): boolean {
    if (dashboard.isSystem || dashboard.visibility === 'ALL_USERS') {
      return true;
    }
    if (actor.baseRole === 'OWNER' || actor.baseRole === 'ADMIN') {
      return true;
    }
    if (dashboard.createdById === actor.userId) {
      return true;
    }
    if (
      dashboard.visibility === 'CUSTOM' &&
      actor.organizationRoleId &&
      dashboard.allowedRoleIds.includes(actor.organizationRoleId)
    ) {
      return true;
    }
    return false;
  }

  private toSummaryDto(
    dashboard: DashboardWithCount,
    userId: string,
  ): AnalyticsDashboardSummaryDto {
    return {
      id: dashboard.id,
      slug: dashboard.slug,
      name: dashboard.name,
      description: dashboard.description,
      isSystem: dashboard.isSystem,
      isDefault: dashboard.isDefault,
      visibility: dashboard.visibility,
      allowedRoleIds: dashboard.allowedRoleIds,
      starred: dashboard.starredByUserIds.includes(userId),
      widgetCount: dashboard._count.widgets,
      createdById: dashboard.createdById,
      createdAt: dashboard.createdAt.toISOString(),
      updatedAt: dashboard.updatedAt.toISOString(),
    };
  }

  private async buildDetailDto(
    dashboard: DashboardWithWidgets,
    filters: AnalyticsFilterInput,
    userId: string,
  ): Promise<AnalyticsDashboardDetailDto> {
    const computedMap = await this.queryEngine.computeWidgets(
      dashboard.widgets,
      filters,
    );

    return {
      id: dashboard.id,
      slug: dashboard.slug,
      name: dashboard.name,
      description: dashboard.description,
      isSystem: dashboard.isSystem,
      isDefault: dashboard.isDefault,
      visibility: dashboard.visibility,
      allowedRoleIds: dashboard.allowedRoleIds,
      starred: dashboard.starredByUserIds.includes(userId),
      widgetCount: dashboard.widgets.length,
      createdById: dashboard.createdById,
      createdAt: dashboard.createdAt.toISOString(),
      updatedAt: dashboard.updatedAt.toISOString(),
      filters,
      widgets: dashboard.widgets.map((widget) => ({
        id: widget.id,
        dashboardId: widget.dashboardId,
        title: widget.title,
        subtitle: widget.subtitle,
        type: widget.type,
        style: widget.style,
        module: widget.module,
        config: (widget.config ?? {}) as WidgetConfig,
        colSpan: widget.colSpan,
        position: widget.position,
        data: computedMap.get(widget.id)!,
      })),
    };
  }
}
