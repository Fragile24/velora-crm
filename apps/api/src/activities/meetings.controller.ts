import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { RequirePlanFeature } from '../billing/require-plan-feature.decorator.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import { RequirePermissions } from '../rbac/require-permissions.decorator.js';
import { ActivitiesService } from './activities.service.js';
import type {
  ExportActivitiesDto,
  MassDeleteActivitiesDto,
  MassUpdateActivitiesDto,
} from './dto/activity-bulk.dto.js';
import type {
  CreateActivityDto,
  UpdateActivityDto,
} from './dto/create-activity.dto.js';

@Controller('meetings')
export class MeetingsController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.ACTIVITIES_READ)
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.activitiesService.findAll('MEETING', query);
  }

  @Patch('mass-update')
  @RequirePermissions(PERMISSIONS.ACTIVITIES_UPDATE, PERMISSIONS.ACTIVITIES_BULK)
  @RequirePlanFeature('bulkActions')
  massUpdate(@Body() body: MassUpdateActivitiesDto) {
    return this.activitiesService.massUpdate('MEETING', body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.ACTIVITIES_DELETE, PERMISSIONS.ACTIVITIES_BULK)
  @RequirePlanFeature('bulkActions')
  massDelete(@Body() body: MassDeleteActivitiesDto) {
    return this.activitiesService.massDelete('MEETING', body);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @RequirePermissions(PERMISSIONS.ACTIVITIES_EXPORT)
  @RequirePlanFeature('dataExport')
  async exportRecords(
    @Body() body: ExportActivitiesDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { content, contentType, filename } =
      await this.activitiesService.exportActivities('MEETING', body);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return content;
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.ACTIVITIES_READ)
  findOne(@Param('id') id: string) {
    return this.activitiesService.findOne('MEETING', id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ACTIVITIES_CREATE)
  create(@Body() body: CreateActivityDto) {
    return this.activitiesService.create('MEETING', body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.ACTIVITIES_UPDATE)
  update(@Param('id') id: string, @Body() body: UpdateActivityDto) {
    return this.activitiesService.update('MEETING', id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.ACTIVITIES_DELETE)
  remove(@Param('id') id: string) {
    return this.activitiesService.remove('MEETING', id);
  }
}
