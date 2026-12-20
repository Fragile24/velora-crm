import { Global, Module } from '@nestjs/common';
import { BillingBankWebhookService } from './billing-bank-webhook.service.js';
import { BillingController } from './billing.controller.js';
import { BillingReceiptRepository } from './billing-receipt.repository.js';
import { BillingReceiptService } from './billing-receipt.service.js';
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
    BillingReceiptRepository,
    BillingReceiptService,
    BillingService,
    BillingBankWebhookService,
    PlanEntitlementsService,
    PlanFeatureGuard,
  ],
  exports: [
    BillingRepository,
    BillingReceiptService,
    BillingService,
    PlanEntitlementsService,
    PlanFeatureGuard,
  ],
})
export class BillingModule {}
