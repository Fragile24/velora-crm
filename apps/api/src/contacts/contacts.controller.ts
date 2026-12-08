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
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.contactsService.findAll(query);
  }

  @Patch('mass-update')
  massUpdate(@Body() body: MassUpdateContactsDto) {
    return this.contactsService.massUpdate(body);
  }

  @Post('mass-delete')
  @HttpCode(200)
  massDelete(@Body() body: MassDeleteContactsDto) {
    return this.contactsService.massDelete(body);
  }

  @Post('mass-email')
  @HttpCode(200)
  massEmail(@Body() body: MassEmailContactsDto) {
    return this.contactsService.massEmail(body);
  }

  @Post('export')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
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
  findOne(@Param('id') id: string) {
    return this.contactsService.findOne(id);
  }

  @Post()
  create(@Body() body: CreateContactDto) {
    return this.contactsService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateContactDto) {
    return this.contactsService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactsService.remove(id);
  }
}
