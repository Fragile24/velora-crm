import { Module } from '@nestjs/common';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { ContactsController } from './contacts.controller.js';
import { ContactsRepository } from './contacts.repository.js';
import { ContactsService } from './contacts.service.js';

@Module({
  controllers: [ContactsController],
  providers: [RateLimitGuard, ContactsRepository, ContactsService],
})
export class ContactsModule {}
