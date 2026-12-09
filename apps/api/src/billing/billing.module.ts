import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller.js';
import { BillingRepository } from './billing.repository.js';
import { BillingService } from './billing.service.js';
import { BillingWebhooksController } from './billing-webhooks.controller.js';

@Module({
  controllers: [BillingController, BillingWebhooksController],
  providers: [BillingRepository, BillingService],
  exports: [BillingService],
})
export class BillingModule {}
