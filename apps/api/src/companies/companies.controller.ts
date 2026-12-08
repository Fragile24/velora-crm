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
import { CompaniesService } from './companies.service.js';
import type {
  ExportCompaniesDto,
  MassDeleteCompaniesDto,
  MassUpdateCompaniesDto,
} from './dto/company-bulk.dto.js';
import type {
  CreateCompanyDto,
  UpdateCompanyDto,
} from './dto/create-company.dto.js';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.companiesService.findAll(query);
  }

  @Patch('mass-update')
  massUpdate(@Body() body: MassUpdateCompaniesDto) {
    return this.companiesService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  massDelete(@Body() body: MassDeleteCompaniesDto) {
    return this.companiesService.massDelete(body);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async exportCompanies(
    @Body() body: ExportCompaniesDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { content, contentType, filename } =
      await this.companiesService.exportCompanies(body);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return content;
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.companiesService.findOne(id);
  }

  @Post()
  create(@Body() body: CreateCompanyDto) {
    return this.companiesService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateCompanyDto) {
    return this.companiesService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.companiesService.remove(id);
  }
}
