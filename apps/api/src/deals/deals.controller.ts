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
import type { LinkLeadToDealDto } from '../record-links/dto/link-record.dto.js';
import { RecordLinksService } from '../record-links/record-links.service.js';
import { DealsService } from './deals.service.js';
import type {
  ExportDealsDto,
  MassDeleteDealsDto,
  MassUpdateDealsDto,
} from './dto/deal-bulk.dto.js';
import type { CreateDealDto, UpdateDealDto } from './dto/create-deal.dto.js';

@Controller('deals')
export class DealsController {
  constructor(
    private readonly dealsService: DealsService,
    private readonly recordLinksService: RecordLinksService,
  ) {}

  @Get()
  @RequirePermissions(PERMISSIONS.DEALS_READ)
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.dealsService.findAll(query);
  }

  @Patch('mass-update')
  @RequirePermissions(PERMISSIONS.DEALS_UPDATE, PERMISSIONS.DEALS_BULK)
  @RequirePlanFeature('bulkActions')
  massUpdate(@Body() body: MassUpdateDealsDto) {
    return this.dealsService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.DEALS_DELETE, PERMISSIONS.DEALS_BULK)
  @RequirePlanFeature('bulkActions')
  massDelete(@Body() body: MassDeleteDealsDto) {
    return this.dealsService.massDelete(body);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @RequirePermissions(PERMISSIONS.DEALS_EXPORT)
  @RequirePlanFeature('dataExport')
  async exportDeals(
    @Body() body: ExportDealsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { content, contentType, filename } =
      await this.dealsService.exportDeals(body);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return content;
  }

  @Get(':id/leads')
  @RequirePermissions(PERMISSIONS.DEALS_READ, PERMISSIONS.LEADS_READ)
  findLeads(@Param('id') id: string) {
    return this.recordLinksService.leadsForDeal(id);
  }

  @Post(':id/leads')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.DEALS_UPDATE, PERMISSIONS.LEADS_READ)
  linkLead(@Param('id') id: string, @Body() body: LinkLeadToDealDto) {
    return this.recordLinksService.linkLeadToDeal(id, body);
  }

  @Delete(':id/leads/:leadId')
  @RequirePermissions(PERMISSIONS.DEALS_UPDATE, PERMISSIONS.LEADS_READ)
  unlinkLead(@Param('id') id: string, @Param('leadId') leadId: string) {
    return this.recordLinksService.unlinkLeadFromDeal(id, leadId);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.DEALS_READ)
  findOne(@Param('id') id: string) {
    return this.dealsService.findOne(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.DEALS_CREATE)
  create(@Body() body: CreateDealDto) {
    return this.dealsService.create(body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.DEALS_UPDATE)
  update(@Param('id') id: string, @Body() body: UpdateDealDto) {
    return this.dealsService.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.DEALS_DELETE)
  remove(@Param('id') id: string) {
    return this.dealsService.remove(id);
  }
}
