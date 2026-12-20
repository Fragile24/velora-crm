import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BillingReceiptService } from '../billing/billing-receipt.service.js';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import {
  AllowBillingReviewer,
  PlatformAdminGuard,
  type PlatformAdminRequest,
} from './platform-admin.guard.js';
import {
  PlatformLaunchService,
  type UpdateSiteReleaseDto,
} from './platform-launch.service.js';
import { PlatformAdminService } from './platform-admin.service.js';
import { PlatformAdminUsersService } from './platform-admin-users.service.js';
import type {
  AddPlatformTenantMemberDto,
  OverrideTenantPlanDto,
  ResetPlatformUserPasswordDto,
  ResolveTenantPaymentDto,
  RunTenantRepairsDto,
  UpdatePlatformTenantDto,
  UpdatePlatformTenantMemberDto,
} from './platform-admin.types.js';

@PublicTenant()
@UseGuards(PlatformAdminGuard)
@Controller('platform-admin')
export class PlatformAdminController {
  constructor(
    private readonly service: PlatformAdminService,
    private readonly usersService: PlatformAdminUsersService,
    private readonly launchService: PlatformLaunchService,
    private readonly billingReceipts: BillingReceiptService,
  ) {}

  @Get('release')
  getReleaseStatus() {
    return this.launchService.getAdminStatus();
  }

  @Patch('release')
  updateReleaseStatus(
    @Body() body: UpdateSiteReleaseDto,
    @Req() request: PlatformAdminRequest,
  ) {
    return this.launchService.updateStatus(body, request.platformAdmin!);
  }

  @Get('tenants')
  @AllowBillingReviewer()
  listTenants(
    @Query('search') search?: string,
    @Query('plan') plan?: string,
    @Query('status') status?: string,
  ) {
    return this.service.listTenants({ search, plan, status });
  }

  @Get('tenants/:tenantId')
  @AllowBillingReviewer()
  getTenantDetail(
    @Param('tenantId') tenantId: string,
    @Req() request: PlatformAdminRequest,
  ) {
    return this.service.getTenantDetail(tenantId, request.platformAdmin);
  }

  @Patch('tenants/:tenantId')
  updateTenant(
    @Param('tenantId') tenantId: string,
    @Body() body: UpdatePlatformTenantDto,
    @Req() request: PlatformAdminRequest,
  ) {
    return this.service.updateTenant(tenantId, body, request.platformAdmin!);
  }

  @Patch('tenants/:tenantId/plan')
  overrideTenantPlan(
    @Param('tenantId') tenantId: string,
    @Body() body: OverrideTenantPlanDto,
    @Req() request: PlatformAdminRequest,
  ) {
    return this.service.overrideTenantPlan(
      tenantId,
      body,
      request.platformAdmin!,
    );
  }

  @Post('tenants/:tenantId/payments/:paymentId/resolve')
  @AllowBillingReviewer()
  async resolveTenantPayment(
    @Param('tenantId') tenantId: string,
    @Param('paymentId') paymentId: string,
    @Body() body: ResolveTenantPaymentDto,
    @Req() request: PlatformAdminRequest,
  ) {
    const result = await this.service.resolveTenantPayment(
      tenantId,
      paymentId,
      body,
      request.platformAdmin!,
    );
    if (body?.status === 'PAID') {
      void this.billingReceipts.sendReceiptForPayment(tenantId, paymentId);
    }
    return result;
  }

  @Post('tenants/:tenantId/members')
  async addTenantMember(
    @Param('tenantId') tenantId: string,
    @Body() body: AddPlatformTenantMemberDto,
    @Req() request: PlatformAdminRequest,
  ) {
    await this.usersService.addTenantMember(
      tenantId,
      body,
      request.platformAdmin!,
      request.platformAdminSessionId,
    );
    return this.service.getTenantDetail(tenantId);
  }

  @Patch('tenants/:tenantId/members/:memberId')
  async updateTenantMember(
    @Param('tenantId') tenantId: string,
    @Param('memberId') memberId: string,
    @Body() body: UpdatePlatformTenantMemberDto,
    @Req() request: PlatformAdminRequest,
  ) {
    await this.usersService.updateTenantMember(
      tenantId,
      memberId,
      body,
      request.platformAdmin!,
    );
    return this.service.getTenantDetail(tenantId);
  }

  @Delete('tenants/:tenantId/members/:memberId')
  async removeTenantMember(
    @Param('tenantId') tenantId: string,
    @Param('memberId') memberId: string,
    @Req() request: PlatformAdminRequest,
  ) {
    await this.usersService.removeTenantMember(
      tenantId,
      memberId,
      request.platformAdmin!,
    );
    return this.service.getTenantDetail(tenantId);
  }

  @Delete('tenants/:tenantId/invitations/:invitationId')
  async revokeTenantInvitation(
    @Param('tenantId') tenantId: string,
    @Param('invitationId') invitationId: string,
    @Req() request: PlatformAdminRequest,
  ) {
    await this.usersService.revokeTenantInvitation(
      tenantId,
      invitationId,
      request.platformAdmin!,
    );
    return this.service.getTenantDetail(tenantId);
  }

  @Post('tenants/:tenantId/repair')
  runTenantRepairs(
    @Param('tenantId') tenantId: string,
    @Body() body: RunTenantRepairsDto,
    @Req() request: PlatformAdminRequest,
  ) {
    return this.service.runTenantRepairs(
      tenantId,
      body,
      request.platformAdmin!,
    );
  }

  @Get('users')
  listUsers(@Query('search') search?: string) {
    return this.usersService.listUsers(search);
  }

  @Post('users/:userId/reset-password')
  resetUserPassword(
    @Param('userId') userId: string,
    @Body() body: ResetPlatformUserPasswordDto,
    @Req() request: PlatformAdminRequest,
  ) {
    return this.usersService.resetUserPassword(
      userId,
      body,
      request.platformAdmin,
      request.platformAdminSessionId,
    );
  }

  @Post('users/:userId/revoke-sessions')
  revokeUserSessions(
    @Param('userId') userId: string,
    @Req() request: PlatformAdminRequest,
  ) {
    return this.usersService.revokeUserSessions(
      userId,
      request.platformAdmin,
      request.platformAdminSessionId,
    );
  }

  @Post('users/:userId/complete-onboarding')
  completeUserOnboarding(
    @Param('userId') userId: string,
    @Req() request: PlatformAdminRequest,
  ) {
    return this.usersService.completeUserOnboarding(
      userId,
      request.platformAdmin,
    );
  }
}
