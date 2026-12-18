import { Module } from '@nestjs/common';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { RecordLinksModule } from '../record-links/record-links.module.js';
import { LeadsController } from './leads.controller.js';
import { LeadsRepository } from './leads.repository.js';
import { LeadsService } from './leads.service.js';

@Module({
  imports: [RecordLinksModule],
  controllers: [LeadsController],
  providers: [RateLimitGuard, LeadsRepository, LeadsService],
})
export class LeadsModule {}
