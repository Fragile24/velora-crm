import {
  Body,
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
import type { MomoIpnPayload } from './providers/momo.provider.js';

@PublicTenant()
@Controller('billing/webhooks')
export class BillingWebhooksController {
  constructor(private readonly billingService: BillingService) {}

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

  @Post('momo')
  @HttpCode(204)
  async handleMomo(@Body() body: MomoIpnPayload): Promise<void> {
    await this.billingService.handleMomoWebhook(body);
  }
}
