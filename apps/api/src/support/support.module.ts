import { Module } from '@nestjs/common';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { SupportController } from './support.controller.js';
import { SupportService } from './support.service.js';

@Module({
  controllers: [SupportController],
  providers: [RateLimitGuard, SupportService],
})
export class SupportModule {}
