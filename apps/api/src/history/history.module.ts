import { Global, Module } from '@nestjs/common';
import { HistoryController } from './history.controller.js';
import { RecordHistoryService } from './record-history.service.js';

@Global()
@Module({
  controllers: [HistoryController],
  providers: [RecordHistoryService],
  exports: [RecordHistoryService],
})
export class HistoryModule {}
