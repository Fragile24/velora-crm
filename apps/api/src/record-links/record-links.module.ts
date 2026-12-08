import { Module } from '@nestjs/common';
import { RecordLinksRepository } from './record-links.repository.js';
import { RecordLinksService } from './record-links.service.js';

@Module({
  providers: [RecordLinksRepository, RecordLinksService],
  exports: [RecordLinksService],
})
export class RecordLinksModule {}
