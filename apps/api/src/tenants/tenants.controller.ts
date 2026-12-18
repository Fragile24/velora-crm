import { Body, Controller, Get, Post } from '@nestjs/common';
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
import type { CreateTenantDto } from './dto/create-tenant.dto.js';
import { TenantsService } from './tenants.service.js';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get()
  @SkipPermissions()
  findAllActive(@CurrentActor() actor: ActiveActor) {
    return this.tenantsService.findAllActiveForUser(actor.userId);
  }

  @Post()
  @SkipPermissions()
  create(
    @Body() body: CreateTenantDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.tenantsService.create(body, actor);
  }

  @Get('current')
  @SkipPermissions()
  getCurrent(@CurrentTenant() tenant: ActiveTenant) {
    return this.tenantsService.findById(tenant.tenantId);
  }

  @Get('members')
  @RequirePermissions(PERMISSIONS.MEMBERS_READ)
  getMembers() {
    return this.tenantsService.findMembers();
  }
}
