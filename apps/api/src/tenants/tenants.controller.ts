import { Body, Controller, Get, Post } from '@nestjs/common';
import { SkipPermissions } from '../rbac/require-permissions.decorator.js';
import { CurrentTenant } from '../tenancy/current-tenant.decorator.js';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import type { ActiveTenant } from '../tenancy/tenant-context.service.js';
import type { CreateTenantDto } from './dto/create-tenant.dto.js';
import { TenantsService } from './tenants.service.js';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @PublicTenant()
  @Get()
  findAllActive() {
    return this.tenantsService.findAllActive();
  }

  @PublicTenant()
  @Post()
  create(@Body() body: CreateTenantDto) {
    return this.tenantsService.create(body);
  }

  @Get('current')
  @SkipPermissions()
  getCurrent(@CurrentTenant() tenant: ActiveTenant) {
    return this.tenantsService.findById(tenant.tenantId);
  }

  @Get('members')
  @SkipPermissions()
  getMembers() {
    return this.tenantsService.findMembers();
  }
}
