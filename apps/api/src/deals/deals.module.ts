import { Module } from '@nestjs/common';
import { RecordLinksModule } from '../record-links/record-links.module.js';
import { DealsController } from './deals.controller.js';
import { DealsRepository } from './deals.repository.js';
import { DealsService } from './deals.service.js';

@Module({
  imports: [RecordLinksModule],
  controllers: [DealsController],
  providers: [DealsRepository, DealsService],
})
export class DealsModule {}
