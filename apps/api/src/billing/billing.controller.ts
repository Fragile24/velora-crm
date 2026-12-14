import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentActor } from '../rbac/current-actor.decorator.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import {
  RequirePermissions,
  SkipPermissions,
} from '../rbac/require-permissions.decorator.js';
import { CurrentTenant } from '../tenancy/current-tenant.decorator.js';
import type {
  ActiveActor,
  ActiveTenant,
} from '../tenancy/tenant-context.service.js';
import { BillingService } from './billing.service.js';
import type { BillingCheckoutDto } from './dto/billing.dto.js';

@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.BILLING_READ)
  getOverview(
    @CurrentTenant() tenant: ActiveTenant,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.billingService.getOverview(tenant.tenantId, actor);
  }

  @Get('entitlements')
  @SkipPermissions()
  getEntitlements(@CurrentTenant() tenant: ActiveTenant) {
    return this.billingService.getEntitlements(tenant.tenantId);
  }

  @Post('checkout')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  createCheckout(
    @CurrentTenant() tenant: ActiveTenant,
    @CurrentActor() actor: ActiveActor,
    @Body() body: BillingCheckoutDto,
  ) {
    return this.billingService.createCheckout({
      tenantId: tenant.tenantId,
      actor,
      dto: body,
    });
  }

  @Post('portal')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  createPortal(@CurrentTenant() tenant: ActiveTenant) {
    return this.billingService.createPortal(tenant.tenantId);
  }

  @Post('payments/:id/transferred')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  markTransferred(
    @CurrentTenant() tenant: ActiveTenant,
    @CurrentActor() actor: ActiveActor,
    @Param('id') id: string,
  ) {
    return this.billingService.markTransferred(tenant.tenantId, actor, id);
  }

  @Post('payments/:id/confirm')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  confirmPayment(
    @CurrentTenant() tenant: ActiveTenant,
    @CurrentActor() actor: ActiveActor,
    @Param('id') id: string,
  ) {
    return this.billingService.confirmPayment(tenant.tenantId, actor, id);
  }

  @Post('payments/:id/reject')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  rejectPayment(
    @CurrentTenant() tenant: ActiveTenant,
    @CurrentActor() actor: ActiveActor,
    @Param('id') id: string,
  ) {
    return this.billingService.rejectPayment(tenant.tenantId, actor, id);
  }

  @Post('subscription/cancel')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  cancelSubscription(
    @CurrentTenant() tenant: ActiveTenant,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.billingService.cancelSubscription(tenant.tenantId, actor);
  }

  @Post('subscription/resume')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  resumeSubscription(
    @CurrentTenant() tenant: ActiveTenant,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.billingService.resumeSubscription(tenant.tenantId, actor);
  }
}
