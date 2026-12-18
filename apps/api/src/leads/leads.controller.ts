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
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { RateLimit } from '../common/rate-limit/rate-limit.decorator.js';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { RequirePlanFeature } from '../billing/require-plan-feature.decorator.js';
import { CurrentActor } from '../rbac/current-actor.decorator.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import { RequirePermissions } from '../rbac/require-permissions.decorator.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type {
  LinkCampaignToLeadDto,
  LinkDealToLeadDto,
} from '../record-links/dto/link-record.dto.js';
import { RecordLinksService } from '../record-links/record-links.service.js';
import type { CreateLeadDto, UpdateLeadDto } from './dto/create-lead.dto.js';
import type {
  ExportLeadsDto,
  MassDeleteLeadsDto,
  MassEmailLeadsDto,
  MassUpdateLeadsDto,
} from './dto/lead-bulk.dto.js';
import { LeadsService } from './leads.service.js';

@Controller('leads')
export class LeadsController {
  constructor(
    private readonly leadsService: LeadsService,
    private readonly recordLinksService: RecordLinksService,
  ) {}

  @Get()
  @RequirePermissions(PERMISSIONS.LEADS_READ)
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.leadsService.findAll(query);
  }

  @Patch('mass-update')
  @RequirePermissions(PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_BULK)
  @RequirePlanFeature('bulkActions')
  massUpdate(@Body() body: MassUpdateLeadsDto) {
    return this.leadsService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.LEADS_DELETE, PERMISSIONS.LEADS_BULK)
  @RequirePlanFeature('bulkActions')
  massDelete(@Body() body: MassDeleteLeadsDto) {
    return this.leadsService.massDelete(body);
  }

  @Post('mass-email')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 10, windowMs: 60_000, keyPrefix: 'leads:mass-email' })
  @RequirePermissions(PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_BULK)
  @RequirePlanFeature('massEmail')
  massEmail(
    @Body() body: MassEmailLeadsDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.leadsService.massEmail(body, actor);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @RequirePermissions(PERMISSIONS.LEADS_EXPORT)
  @RequirePlanFeature('dataExport')
  async exportLeads(
    @Body() body: ExportLeadsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { content, contentType, filename } =
      await this.leadsService.exportLeads(body);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return content;
  }

  @Get(':id/campaigns')
  @RequirePermissions(PERMISSIONS.LEADS_READ, PERMISSIONS.CAMPAIGNS_READ)
  @RequirePlanFeature('campaigns')
  findCampaigns(@Param('id') id: string) {
    return this.recordLinksService.campaignsForLead(id);
  }

  @Post(':id/campaigns')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.LEADS_UPDATE, PERMISSIONS.CAMPAIGNS_READ)
  @RequirePlanFeature('campaigns')
  linkCampaign(@Param('id') id: string, @Body() body: LinkCampaignToLeadDto) {
    return this.recordLinksService.linkCampaignToLead(id, body);
  }

  @Delete(':id/campaigns/:campaignId')
  @RequirePermissions(PERMISSIONS.LEADS_UPDATE, PERMISSIONS.CAMPAIGNS_READ)
  @RequirePlanFeature('campaigns')
  unlinkCampaign(
    @Param('id') id: string,
    @Param('campaignId') campaignId: string,
  ) {
    return this.recordLinksService.unlinkCampaignFromLead(id, campaignId);
  }

  @Get(':id/deals')
  @RequirePermissions(PERMISSIONS.LEADS_READ, PERMISSIONS.DEALS_READ)
  findDeals(@Param('id') id: string) {
    return this.recordLinksService.dealsForLead(id);
  }

  @Post(':id/deals')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.LEADS_UPDATE, PERMISSIONS.DEALS_READ)
  linkDeal(@Param('id') id: string, @Body() body: LinkDealToLeadDto) {
    return this.recordLinksService.linkDealToLead(id, body);
  }

  @Delete(':id/deals/:dealId')
  @RequirePermissions(PERMISSIONS.LEADS_UPDATE, PERMISSIONS.DEALS_READ)
  unlinkDeal(@Param('id') id: string, @Param('dealId') dealId: string) {
    return this.recordLinksService.unlinkDealFromLead(id, dealId);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.LEADS_READ)
  findOne(@Param('id') id: string) {
    return this.leadsService.findOne(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.LEADS_CREATE)
  create(@Body() body: CreateLeadDto) {
    return this.leadsService.create(body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.LEADS_UPDATE)
  update(@Param('id') id: string, @Body() body: UpdateLeadDto) {
    return this.leadsService.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.LEADS_DELETE)
  remove(@Param('id') id: string) {
    return this.leadsService.remove(id);
  }
}
