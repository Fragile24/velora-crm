import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { RequirePlanFeature } from '../billing/require-plan-feature.decorator.js';
import { CurrentActor } from '../rbac/current-actor.decorator.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import { RequirePermissions } from '../rbac/require-permissions.decorator.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { AnalyticsService } from './analytics.service.js';
import {
  parseAnalyticsFilters,
  type CreateDashboardDto,
  type CreateWidgetDto,
  type ExportDashboardDto,
  type ReorderWidgetsDto,
  type UpdateDashboardDto,
  type UpdateWidgetDto,
} from './dto/analytics.dto.js';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('home')
  @RequirePermissions(PERMISSIONS.ANALYTICS_READ)
  getHomeAnalytics(@CurrentActor() actor: ActiveActor) {
    return this.analyticsService.getHomeAnalytics(actor);
  }

  @Get('catalog')
  @RequirePermissions(PERMISSIONS.ANALYTICS_READ)
  getCatalog(@CurrentActor() actor: ActiveActor) {
    return this.analyticsService.getCatalog(actor);
  }

  @Get('dashboards')
  @RequirePermissions(PERMISSIONS.ANALYTICS_READ)
  listDashboards(@CurrentActor() actor: ActiveActor) {
    return this.analyticsService.listDashboards(actor);
  }

  @Post('dashboards')
  @RequirePermissions(PERMISSIONS.ANALYTICS_MANAGE)
  @RequirePlanFeature('customDashboards')
  createDashboard(
    @Body() body: CreateDashboardDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.createDashboard(body, actor);
  }

  @Get('dashboards/:id')
  @RequirePermissions(PERMISSIONS.ANALYTICS_READ)
  getDashboard(
    @Param('id') id: string,
    @Query('dateRange') dateRange: string | undefined,
    @Query('ownerId') ownerId: string | undefined,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.getDashboardDetail(
      id,
      parseAnalyticsFilters({ dateRange, ownerId }),
      actor,
    );
  }

  @Patch('dashboards/:id')
  @RequirePermissions(PERMISSIONS.ANALYTICS_MANAGE)
  @RequirePlanFeature('customDashboards')
  updateDashboard(
    @Param('id') id: string,
    @Body() body: UpdateDashboardDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.updateDashboard(id, body, actor);
  }

  @Delete('dashboards/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(PERMISSIONS.ANALYTICS_MANAGE)
  @RequirePlanFeature('customDashboards')
  deleteDashboard(
    @Param('id') id: string,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.deleteDashboard(id, actor);
  }

  @Post('dashboards/:id/star')
  @RequirePermissions(PERMISSIONS.ANALYTICS_READ)
  toggleStar(@Param('id') id: string, @CurrentActor() actor: ActiveActor) {
    return this.analyticsService.toggleStar(id, actor);
  }

  @Post('dashboards/:id/clone')
  @RequirePermissions(PERMISSIONS.ANALYTICS_MANAGE)
  @RequirePlanFeature('customDashboards')
  cloneDashboard(
    @Param('id') id: string,
    @Body() body: { name?: string },
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.cloneDashboard(id, actor, body?.name);
  }

  @Post('dashboards/:id/export')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @RequirePermissions(PERMISSIONS.ANALYTICS_READ)
  @RequirePlanFeature('dataExport')
  async exportDashboard(
    @Param('id') id: string,
    @Body() body: ExportDashboardDto,
    @CurrentActor() actor: ActiveActor,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.analyticsService.exportDashboard(id, body, actor);
    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    return result.content;
  }

  @Post('dashboards/:id/widgets')
  @RequirePermissions(PERMISSIONS.ANALYTICS_MANAGE)
  @RequirePlanFeature('customDashboards')
  addWidget(
    @Param('id') id: string,
    @Query('dateRange') dateRange: string | undefined,
    @Query('ownerId') ownerId: string | undefined,
    @Body() body: CreateWidgetDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.addWidget(
      id,
      body,
      parseAnalyticsFilters({ dateRange, ownerId }),
      actor,
    );
  }

  @Patch('dashboards/:id/widgets/reorder')
  @RequirePermissions(PERMISSIONS.ANALYTICS_MANAGE)
  @RequirePlanFeature('customDashboards')
  reorderWidgets(
    @Param('id') id: string,
    @Query('dateRange') dateRange: string | undefined,
    @Query('ownerId') ownerId: string | undefined,
    @Body() body: ReorderWidgetsDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.reorderWidgets(
      id,
      body,
      parseAnalyticsFilters({ dateRange, ownerId }),
      actor,
    );
  }

  @Patch('dashboards/:id/widgets/:widgetId')
  @RequirePermissions(PERMISSIONS.ANALYTICS_MANAGE)
  @RequirePlanFeature('customDashboards')
  updateWidget(
    @Param('id') id: string,
    @Param('widgetId') widgetId: string,
    @Query('dateRange') dateRange: string | undefined,
    @Query('ownerId') ownerId: string | undefined,
    @Body() body: UpdateWidgetDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.updateWidget(
      id,
      widgetId,
      body,
      parseAnalyticsFilters({ dateRange, ownerId }),
      actor,
    );
  }

  @Delete('dashboards/:id/widgets/:widgetId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(PERMISSIONS.ANALYTICS_MANAGE)
  @RequirePlanFeature('customDashboards')
  deleteWidget(
    @Param('id') id: string,
    @Param('widgetId') widgetId: string,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.analyticsService.deleteWidget(id, widgetId, actor);
  }
}
