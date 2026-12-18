import {
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import { BillingService } from './billing.service.js';
import { BillingBankWebhookService } from './billing-bank-webhook.service.js';

@PublicTenant()
@Controller('billing/webhooks')
export class BillingWebhooksController {
  constructor(
    private readonly billingService: BillingService,
    private readonly billingBankWebhookService: BillingBankWebhookService,
  ) {}

  @Post('stripe')
  @HttpCode(200)
  handleStripe(
    @Req() request: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature?: string,
  ) {
    return this.billingService.handleStripeWebhook(
      request.rawBody,
      signature,
    );
  }

  @Post('bank')
  @HttpCode(200)
  handleBank(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-velora-webhook-key') webhookKey?: string,
  ) {
    return this.billingBankWebhookService.handleWebhook({
      rawBody: request.rawBody,
      webhookKey,
    });
  }
}
