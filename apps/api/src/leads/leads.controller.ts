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
  constructor(private readonly leadsService: LeadsService) {}

  @Get()
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.leadsService.findAll(query);
  }

  @Patch('mass-update')
  massUpdate(@Body() body: MassUpdateLeadsDto) {
    return this.leadsService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  massDelete(@Body() body: MassDeleteLeadsDto) {
    return this.leadsService.massDelete(body);
  }

  @Post('mass-email')
  @HttpCode(200)
  massEmail(@Body() body: MassEmailLeadsDto) {
    return this.leadsService.massEmail(body);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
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

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.leadsService.findOne(id);
  }

  @Post()
  create(@Body() body: CreateLeadDto) {
    return this.leadsService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateLeadDto) {
    return this.leadsService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.leadsService.remove(id);
  }
}
