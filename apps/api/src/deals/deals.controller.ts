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
import { DealsService } from './deals.service.js';
import type {
  ExportDealsDto,
  MassDeleteDealsDto,
  MassUpdateDealsDto,
} from './dto/deal-bulk.dto.js';
import type {
  CreateDealDto,
  UpdateDealDto,
} from './dto/create-deal.dto.js';

@Controller('deals')
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Get()
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.dealsService.findAll(query);
  }

  @Patch('mass-update')
  massUpdate(@Body() body: MassUpdateDealsDto) {
    return this.dealsService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  massDelete(@Body() body: MassDeleteDealsDto) {
    return this.dealsService.massDelete(body);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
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

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.dealsService.findOne(id);
  }

  @Post()
  create(@Body() body: CreateDealDto) {
    return this.dealsService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateDealDto) {
    return this.dealsService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.dealsService.remove(id);
  }
}
