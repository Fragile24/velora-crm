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
import { AccountsService } from './accounts.service.js';
import type {
  ExportAccountsDto,
  MassDeleteAccountsDto,
  MassUpdateAccountsDto,
} from './dto/account-bulk.dto.js';
import type {
  CreateAccountDto,
  UpdateAccountDto,
} from './dto/create-account.dto.js';

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.ACCOUNTS_READ)
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.accountsService.findAll(query);
  }

  @Patch('mass-update')
  @RequirePermissions(PERMISSIONS.ACCOUNTS_UPDATE, PERMISSIONS.ACCOUNTS_BULK)
  @RequirePlanFeature('bulkActions')
  massUpdate(@Body() body: MassUpdateAccountsDto) {
    return this.accountsService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.ACCOUNTS_DELETE, PERMISSIONS.ACCOUNTS_BULK)
  @RequirePlanFeature('bulkActions')
  massDelete(@Body() body: MassDeleteAccountsDto) {
    return this.accountsService.massDelete(body);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @RequirePermissions(PERMISSIONS.ACCOUNTS_EXPORT)
  @RequirePlanFeature('dataExport')
  async exportAccounts(
    @Body() body: ExportAccountsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { content, contentType, filename } =
      await this.accountsService.exportAccounts(body);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return content;
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.ACCOUNTS_READ)
  findOne(@Param('id') id: string) {
    return this.accountsService.findOne(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ACCOUNTS_CREATE)
  create(@Body() body: CreateAccountDto) {
    return this.accountsService.create(body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.ACCOUNTS_UPDATE)
  update(@Param('id') id: string, @Body() body: UpdateAccountDto) {
    return this.accountsService.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.ACCOUNTS_DELETE)
  remove(@Param('id') id: string) {
    return this.accountsService.remove(id);
  }
}
