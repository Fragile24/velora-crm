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
import type { LinkLeadToCampaignDto } from '../record-links/dto/link-record.dto.js';
import { RecordLinksService } from '../record-links/record-links.service.js';
import { CampaignsService } from './campaigns.service.js';
import type {
  ExportCampaignsDto,
  MassDeleteCampaignsDto,
  MassUpdateCampaignsDto,
} from './dto/campaign-bulk.dto.js';
import type {
  CreateCampaignDto,
  UpdateCampaignDto,
} from './dto/create-campaign.dto.js';

@Controller('campaigns')
@RequirePlanFeature('campaigns')
export class CampaignsController {
  constructor(
    private readonly campaignsService: CampaignsService,
    private readonly recordLinksService: RecordLinksService,
  ) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_READ)
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.campaignsService.findAll(query);
  }

  @Patch('mass-update')
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_UPDATE, PERMISSIONS.CAMPAIGNS_BULK)
  @RequirePlanFeature('bulkActions')
  massUpdate(@Body() body: MassUpdateCampaignsDto) {
    return this.campaignsService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_DELETE, PERMISSIONS.CAMPAIGNS_BULK)
  @RequirePlanFeature('bulkActions')
  massDelete(@Body() body: MassDeleteCampaignsDto) {
    return this.campaignsService.massDelete(body);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_EXPORT)
  @RequirePlanFeature('dataExport')
  async exportCampaigns(
    @Body() body: ExportCampaignsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { content, contentType, filename } =
      await this.campaignsService.exportCampaigns(body);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return content;
  }

  @Get(':id/leads')
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_READ, PERMISSIONS.LEADS_READ)
  findLeads(@Param('id') id: string) {
    return this.recordLinksService.leadsForCampaign(id);
  }

  @Post(':id/leads')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_UPDATE, PERMISSIONS.LEADS_READ)
  linkLead(@Param('id') id: string, @Body() body: LinkLeadToCampaignDto) {
    return this.recordLinksService.linkLeadToCampaign(id, body);
  }

  @Delete(':id/leads/:leadId')
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_UPDATE, PERMISSIONS.LEADS_READ)
  unlinkLead(@Param('id') id: string, @Param('leadId') leadId: string) {
    return this.recordLinksService.unlinkLeadFromCampaign(id, leadId);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_READ)
  findOne(@Param('id') id: string) {
    return this.campaignsService.findOne(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_CREATE)
  create(@Body() body: CreateCampaignDto) {
    return this.campaignsService.create(body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_UPDATE)
  update(@Param('id') id: string, @Body() body: UpdateCampaignDto) {
    return this.campaignsService.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CAMPAIGNS_DELETE)
  remove(@Param('id') id: string) {
    return this.campaignsService.remove(id);
  }
}
