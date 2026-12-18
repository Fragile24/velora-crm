import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from '../auth/auth.service.js';
import { readSessionToken } from '../auth/session.util.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import {
  RequirePermissions,
  SkipPermissions,
} from '../rbac/require-permissions.decorator.js';
import { CurrentTenant } from '../tenancy/current-tenant.decorator.js';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import type {
  ActiveActor,
  ActiveTenant,
} from '../tenancy/tenant-context.service.js';
import type { CreateTenantDto } from './dto/create-tenant.dto.js';
import { TenantsService } from './tenants.service.js';

@Controller('tenants')
export class TenantsController {
  constructor(
    private readonly tenantsService: TenantsService,
    private readonly authService: AuthService,
  ) {}

  private async resolveUserId(request: Request): Promise<string> {
    const token = readSessionToken(request.headers);
    if (!token) {
      throw new UnauthorizedException('Sign in required');
    }
    const session = await this.authService.getSession(token);
    return session.user.id;
  }

  @Get()
  @PublicTenant()
  @SkipPermissions()
  async findAllActive(@Req() request: Request) {
    const userId = await this.resolveUserId(request);
    return this.tenantsService.findAllActiveForUser(userId);
  }

  @Post()
  @PublicTenant()
  @SkipPermissions()
  async create(
    @Body() body: CreateTenantDto,
    @Req() request: Request,
  ) {
    const userId = await this.resolveUserId(request);
    return this.tenantsService.create(body, { userId } as ActiveActor);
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
