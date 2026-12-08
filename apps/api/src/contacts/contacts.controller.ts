import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ContactsService, type CreateContactInput } from './contacts.service.js';

@Controller('contacts')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get()
  findAll() {
    return this.contactsService.findAll();
  }

  @Post()
  create(@Body() body: CreateContactInput) {
    return this.contactsService.create(body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactsService.remove(id);
  }
}
