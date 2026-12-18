import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { hasPlanFeature } from '../billing/billing.constants.js';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import type {
  AnalyticsModule,
  Prisma,
} from '../generated/prisma/client.js';
import { buildCsv } from '../common/export/csv.util.js';
import {
  PERMISSIONS,
  type Permission,
} from '../rbac/permissions.constants.js';
import {
  TenantContextService,
  type ActiveActor,
} from '../tenancy/tenant-context.service.js';
import {
  DASHBOARD_VISIBILITIES,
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
  parseAnalyticsFilters,
  validateAllowedRoleIds,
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

const MODULE_READ_PERMISSION: Record<AnalyticsModule, Permission> = {
  LEADS: PERMISSIONS.LEADS_READ,
  DEALS: PERMISSIONS.DEALS_READ,
  CONTACTS: PERMISSIONS.CONTACTS_READ,
  ACCOUNTS: PERMISSIONS.ACCOUNTS_READ,
  ACTIVITIES: PERMISSIONS.ACTIVITIES_READ,
  CAMPAIGNS: PERMISSIONS.CAMPAIGNS_READ,
};

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly repository: AnalyticsRepository,
    private readonly queryEngine: AnalyticsQueryEngineService,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
    @Optional() private readonly tenantContext?: TenantContextService,
  ) {}

  getCatalog(actor?: ActiveActor) {
    const modules = Object.fromEntries(
      Object.entries(MODULE_CATALOG).filter(([key]) =>
        this.canReadModule(key as AnalyticsModule, actor),
      ),
    );
    return {
      dateRanges: DATE_RANGE_OPTIONS,
      modules,
      widgetTypes: WIDGET_STYLE_CATALOG,
      colSpans: VALID_COL_SPANS,
    };
  }

  getHomeAnalytics(actor?: ActiveActor): Promise<HomeAnalyticsDto> {
    const permissions = actor?.permissions;
    const access = Array.isArray(permissions)
      ? {
          canReadDeals: permissions.includes(PERMISSIONS.DEALS_READ),
          canReadLeads: permissions.includes(PERMISSIONS.LEADS_READ),
          canReadActivities: permissions.includes(PERMISSIONS.ACTIVITIES_READ),
        }
      : {
          canReadDeals: true,
          canReadLeads: true,
          canReadActivities: true,
        };
    return this.queryEngine.computeHomeAnalytics(access);
  }

  async listDashboards(
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardSummaryDto[]> {
    await this.repository.ensureSystemDashboards();
    const all = await this.repository.listDashboards();
    const canReadCampaigns = this.canReadModule('CAMPAIGNS', actor);
    return all
      .filter(
        (dashboard) =>
          (canReadCampaigns || dashboard.slug !== 'marketing-metrics') &&
          this.canViewDashboard(dashboard, actor),
      )
      .map((dashboard) => this.toSummaryDto(dashboard, actor.userId));
  }

  async getDashboardDetail(
    id: string,
    filters: AnalyticsFilterInput,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    await this.repository.ensureSystemDashboards();
    const dashboard = await this.repository.findDashboardById(id);
    if (
      !dashboard ||
      (dashboard.slug === 'marketing-metrics' &&
        !this.canReadModule('CAMPAIGNS', actor)) ||
      !this.canViewDashboard(dashboard, actor)
    ) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    return this.buildDetailDto(dashboard, filters, actor);
  }

  async createDashboard(
    raw: CreateDashboardDto,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    const validated = validateCreateDashboard(raw);
    if (validated.visibility === 'CUSTOM') {
      this.entitlements?.assertFeature('dashboardRoleVisibility');
    }
    if (
      validated.visibility === 'CUSTOM' &&
      validated.allowedRoleIds.length > 0 &&
      typeof this.repository.validateRoleIdsInTenant === 'function'
    ) {
      await this.repository.validateRoleIdsInTenant(validated.allowedRoleIds);
    }
    const slug = `${slugify(validated.name)}-${randomBytes(3).toString('hex')}`;
    const persist = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      if (tx) {
        await this.entitlements?.assertCustomDashboardCapacity(undefined, tx);
      } else {
        await this.entitlements?.assertCustomDashboardCapacity();
      }
      const payload = {
        ...validated,
        allowedRoleIds:
          validated.visibility === 'CUSTOM' ? validated.allowedRoleIds : [],
        slug,
        createdById: actor.userId,
      };
      return tx && tenantId
        ? this.repository.createDashboard(payload, tx, tenantId)
        : this.repository.createDashboard(payload);
    };
    const created =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('dashboards', persist)
        : await persist();
    return this.buildDetailDto(created, { dateRange: 'ALL_TIME' }, actor);
  }

  async updateDashboard(
    id: string,
    raw: UpdateDashboardDto,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new BadRequestException('Request body must be an object');
    }
    const existing = await this.repository.findDashboardById(id);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    this.assertCanManageDashboard(existing, actor);
    if (existing.isSystem && (raw.visibility || raw.allowedRoleIds)) {
      throw new ForbiddenException(
        'Visibility of system-defined dashboards cannot be changed',
      );
    }

    const update: Prisma.AnalyticsDashboardUpdateInput = {};
    if (raw.name !== undefined) {
      const name = typeof raw.name === 'string' ? raw.name.trim() : '';
      if (!name || name.length > 100) {
        throw new BadRequestException(
          'Dashboard name must be between 1 and 100 characters',
        );
      }
      update.name = name;
    }
    if (raw.description !== undefined) {
      update.description =
        typeof raw.description === 'string' && raw.description.trim()
          ? raw.description.trim().slice(0, 500)
          : null;
    }
    const nextVisibility =
      raw.visibility !== undefined && !existing.isSystem
        ? raw.visibility
        : existing.visibility;
    if (raw.visibility !== undefined && !existing.isSystem) {
      if (!DASHBOARD_VISIBILITIES.includes(raw.visibility)) {
        throw new BadRequestException(
          `Invalid visibility "${String(raw.visibility)}"`,
        );
      }
      update.visibility = raw.visibility;
      if (raw.visibility !== 'CUSTOM') {
        update.allowedRoleIds = [];
      }
    }
    if (raw.allowedRoleIds !== undefined && !existing.isSystem) {
      const cleanedRoles = validateAllowedRoleIds(raw.allowedRoleIds);
      if (
        cleanedRoles.length > 0 &&
        typeof this.repository.validateRoleIdsInTenant === 'function'
      ) {
        await this.repository.validateRoleIdsInTenant(cleanedRoles);
      }
      update.allowedRoleIds = nextVisibility === 'CUSTOM' ? cleanedRoles : [];
    }
    if (nextVisibility === 'CUSTOM' && !existing.isSystem) {
      this.entitlements?.assertFeature('dashboardRoleVisibility');
      if (update.allowedRoleIds === undefined) {
        update.allowedRoleIds = existing.allowedRoleIds;
      }
    }
    if (nextVisibility !== 'CUSTOM' && !existing.isSystem) {
      update.allowedRoleIds = [];
    }
    if (raw.isDefault !== undefined) {
      if (raw.isDefault) {
        if (
          actor.baseRole !== 'OWNER' &&
          actor.baseRole !== 'ADMIN'
        ) {
          throw new ForbiddenException(
            'Only workspace Owners and Admins can set the default dashboard',
          );
        }
        if (nextVisibility !== 'ALL_USERS') {
          throw new ForbiddenException(
            'Only dashboards shared with all users can be set as the default',
          );
        }
      }
      update.isDefault = Boolean(raw.isDefault);
    }

    const updated = await this.repository.updateDashboard(id, update);
    return this.buildDetailDto(updated, { dateRange: 'ALL_TIME' }, actor);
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
    this.assertCanManageDashboard(existing, actor);
    await this.repository.deleteDashboard(id);
  }

  async toggleStar(
    id: string,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardSummaryDto> {
    const existing = await this.repository.findDashboardById(id);
    if (
      !existing ||
      (existing.slug === 'marketing-metrics' &&
        !this.canReadModule('CAMPAIGNS', actor)) ||
      !this.canViewDashboard(existing, actor)
    ) {
      throw new NotFoundException('Analytics dashboard not found');
    }

    const updated = await this.repository.toggleStar(id, actor.userId);
    if (!updated) {
      throw new NotFoundException('Analytics dashboard not found');
    }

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
    if (
      !source ||
      (source.slug === 'marketing-metrics' &&
        !this.canReadModule('CAMPAIGNS', actor)) ||
      !this.canViewDashboard(source, actor)
    ) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    const name =
      (typeof customName === 'string' ? customName.trim() : '') ||
      `${source.name} (Copy)`;
    const slug = `${slugify(name)}-${randomBytes(3).toString('hex')}`;
    const persist = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      if (tx) {
        await this.entitlements?.assertCustomDashboardCapacity(undefined, tx);
      } else {
        await this.entitlements?.assertCustomDashboardCapacity();
      }
      const sourcePayload = {
        ...source,
        widgets: source.widgets.filter((widget) =>
          this.canReadModule(widget.module, actor),
        ),
      };
      const target = {
        name: name.slice(0, 100),
        slug,
        createdById: actor.userId,
      };
      return tx && tenantId
        ? this.repository.cloneDashboard(sourcePayload, target, tx, tenantId)
        : this.repository.cloneDashboard(sourcePayload, target);
    };
    const cloned =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('dashboards', persist)
        : await persist();
    return this.buildDetailDto(cloned, { dateRange: 'ALL_TIME' }, actor);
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
    this.assertCanManageDashboard(existing, actor);
    const validated = validateWidgetPayload(raw);
    if (!this.canReadModule(validated.module, actor)) {
      throw new ForbiddenException(
        `Missing required permission: ${MODULE_READ_PERMISSION[validated.module]}`,
      );
    }
    if (validated.module === 'CAMPAIGNS') {
      this.entitlements?.assertFeature('campaigns');
    }
    await this.repository.addWidget(dashboardId, {
      ...validated,
      config: validated.config as Prisma.InputJsonValue,
    });
    const refreshed = await this.repository.findDashboardById(dashboardId);
    if (!refreshed) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    return this.buildDetailDto(refreshed, filters, actor);
  }

  async updateWidget(
    dashboardId: string,
    widgetId: string,
    raw: UpdateWidgetDto,
    filters: AnalyticsFilterInput,
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new BadRequestException('Request body must be an object');
    }
    const existing = await this.repository.findDashboardById(dashboardId);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    this.assertCanManageDashboard(existing, actor);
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
    if (!this.canReadModule(merged.module, actor)) {
      throw new ForbiddenException(
        `Missing required permission: ${MODULE_READ_PERMISSION[merged.module]}`,
      );
    }
    if (merged.module === 'CAMPAIGNS') {
      this.entitlements?.assertFeature('campaigns');
    }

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
    return this.buildDetailDto(refreshed, filters, actor);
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
    this.assertCanManageDashboard(existing, actor);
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
    if (!body || !Array.isArray(body.widgetIds) || body.widgetIds.length === 0) {
      throw new BadRequestException('widgetIds must be a non-empty array');
    }
    const existing = await this.repository.findDashboardById(dashboardId);
    if (!existing || !this.canViewDashboard(existing, actor)) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    this.assertCanManageDashboard(existing, actor);
    await this.repository.reorderWidgets(dashboardId, body.widgetIds);
    const refreshed = await this.repository.findDashboardById(dashboardId);
    if (!refreshed) {
      throw new NotFoundException('Analytics dashboard not found');
    }
    return this.buildDetailDto(refreshed, filters, actor);
  }

  async exportDashboard(
    dashboardId: string,
    dto: ExportDashboardDto,
    actor: ActiveActor,
  ): Promise<{ filename: string; contentType: string; content: string }> {
    const payload = dto && typeof dto === 'object' ? dto : {};
    const filters = parseAnalyticsFilters({
      dateRange: typeof payload.dateRange === 'string' ? payload.dateRange : undefined,
      ownerId: typeof payload.ownerId === 'string' ? payload.ownerId : undefined,
    });
    const detail = await this.getDashboardDetail(dashboardId, filters, actor);
    const format = payload.format === 'json' ? 'json' : 'csv';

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
        if (data.rankings && data.rankings.length > 0) {
          for (const entry of data.rankings) {
            flatRows.push({
              widget: widget.title,
              type: widget.type,
              module: widget.module,
              segment: entry.label,
              metricValue: entry.value,
              secondaryValue: entry.count,
            });
          }
        } else {
          flatRows.push({
            widget: widget.title,
            type: widget.type,
            module: widget.module,
            segment: 'Total',
            metricValue: data.value,
            secondaryValue:
              data.deltaPercent !== null ? `${data.deltaPercent}%` : '',
          });
        }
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

  private assertCanManageDashboard(
    dashboard: Pick<DashboardWithWidgets, 'createdById' | 'isSystem'>,
    actor: ActiveActor,
  ): void {
    if (actor.baseRole === 'OWNER' || actor.baseRole === 'ADMIN') {
      return;
    }
    if (!dashboard.isSystem && dashboard.createdById === actor.userId) {
      return;
    }
    throw new ForbiddenException(
      'You do not have permission to modify this dashboard',
    );
  }

  private canReadModule(
    module: AnalyticsModule,
    actor?: ActiveActor,
  ): boolean {
    if (module === 'CAMPAIGNS' && !this.hasCampaignsFeature()) {
      return false;
    }
    if (!actor || actor.baseRole === 'OWNER') {
      return true;
    }
    return actor.permissions.includes(MODULE_READ_PERMISSION[module]);
  }

  private hasCampaignsFeature(): boolean {
    const plan = this.tenantContext?.get()?.plan;
    return plan ? hasPlanFeature(plan, 'campaigns') : true;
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
    actor: ActiveActor,
  ): Promise<AnalyticsDashboardDetailDto> {
    const visibleWidgets = dashboard.widgets.filter((widget) =>
      this.canReadModule(widget.module, actor),
    );
    const computedMap = await this.queryEngine.computeWidgets(
      visibleWidgets,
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
      starred: dashboard.starredByUserIds.includes(actor.userId),
      widgetCount: visibleWidgets.length,
      createdById: dashboard.createdById,
      createdAt: dashboard.createdAt.toISOString(),
      updatedAt: dashboard.updatedAt.toISOString(),
      filters,
      ...((computedMap as Map<string, unknown> & { truncated?: boolean })
        .truncated
        ? { truncated: true }
        : {}),
      widgets: visibleWidgets.map((widget) => ({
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
