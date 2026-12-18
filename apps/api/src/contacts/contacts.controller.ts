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
import { ContactsService } from './contacts.service.js';
import type {
  ExportContactsDto,
  MassDeleteContactsDto,
  MassEmailContactsDto,
  MassUpdateContactsDto,
} from './dto/contact-bulk.dto.js';
import type {
  CreateContactDto,
  UpdateContactDto,
} from './dto/create-contact.dto.js';

@Controller('contacts')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CONTACTS_READ)
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.contactsService.findAll(query);
  }

  @Patch('mass-update')
  @RequirePermissions(PERMISSIONS.CONTACTS_UPDATE, PERMISSIONS.CONTACTS_BULK)
  @RequirePlanFeature('bulkActions')
  massUpdate(@Body() body: MassUpdateContactsDto) {
    return this.contactsService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.CONTACTS_DELETE, PERMISSIONS.CONTACTS_BULK)
  @RequirePlanFeature('bulkActions')
  massDelete(@Body() body: MassDeleteContactsDto) {
    return this.contactsService.massDelete(body);
  }

  @Post('mass-email')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 10, windowMs: 60_000, keyPrefix: 'contacts:mass-email' })
  @RequirePermissions(PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_BULK)
  @RequirePlanFeature('massEmail')
  massEmail(
    @Body() body: MassEmailContactsDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.contactsService.massEmail(body, actor);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @RequirePermissions(PERMISSIONS.CONTACTS_EXPORT)
  @RequirePlanFeature('dataExport')
  async exportContacts(
    @Body() body: ExportContactsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { content, contentType, filename } =
      await this.contactsService.exportContacts(body);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return content;
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CONTACTS_READ)
  findOne(@Param('id') id: string) {
    return this.contactsService.findOne(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CONTACTS_CREATE)
  create(@Body() body: CreateContactDto) {
    return this.contactsService.create(body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CONTACTS_UPDATE)
  update(@Param('id') id: string, @Body() body: UpdateContactDto) {
    return this.contactsService.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CONTACTS_DELETE)
  remove(@Param('id') id: string) {
    return this.contactsService.remove(id);
  }
}
