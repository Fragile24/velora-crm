import { Controller, Get, Query } from '@nestjs/common';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import { RequirePermissions } from '../rbac/require-permissions.decorator.js';
import { RecordHistoryService } from './record-history.service.js';

@Controller('history')
export class HistoryController {
  constructor(private readonly historyService: RecordHistoryService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.HISTORY_READ)
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.historyService.findAll(query);
  }
}
