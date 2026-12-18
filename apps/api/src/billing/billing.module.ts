import { Global, Module } from '@nestjs/common';
import { BillingController } from './billing.controller.js';
import { BillingBankWebhookService } from './billing-bank-webhook.service.js';
import { BillingRepository } from './billing.repository.js';
import { BillingService } from './billing.service.js';
import { BillingWebhooksController } from './billing-webhooks.controller.js';
import { PlanEntitlementsService } from './plan-entitlements.service.js';
import { PlanFeatureGuard } from './plan-feature.guard.js';

@Global()
@Module({
  controllers: [BillingController, BillingWebhooksController],
  providers: [
    BillingRepository,
    BillingService,
    BillingBankWebhookService,
    PlanEntitlementsService,
    PlanFeatureGuard,
  ],
  exports: [BillingRepository, BillingService, PlanEntitlementsService, PlanFeatureGuard],
})
export class BillingModule {}
