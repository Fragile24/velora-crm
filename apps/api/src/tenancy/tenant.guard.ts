import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../database/prisma.service.js';
import type { TenantAwareRequest } from './current-tenant.decorator.js';
import { PUBLIC_TENANT_KEY } from './public-tenant.decorator.js';
import {
  type ActiveTenant,
  TenantContextService,
} from './tenant-context.service.js';

export const TENANT_ID_HEADER = 'x-tenant-id';
export const TENANT_SLUG_HEADER = 'x-tenant-slug';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      PUBLIC_TENANT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<TenantAwareRequest>();
    const rawTenantId = this.readHeader(request, TENANT_ID_HEADER);
    const rawTenantSlug = this.readHeader(request, TENANT_SLUG_HEADER);

    if (!rawTenantId && !rawTenantSlug) {
      throw new BadRequestException(
        `Missing tenant identifier. Provide "${TENANT_ID_HEADER}" or "${TENANT_SLUG_HEADER}" header.`,
      );
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: rawTenantId ? { id: rawTenantId } : { slug: rawTenantSlug },
      select: { id: true, slug: true, name: true, status: true },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant workspace not found');
    }

    if (tenant.status !== 'ACTIVE') {
      throw new ForbiddenException('Tenant workspace is suspended');
    }

    const activeTenant: ActiveTenant = {
      tenantId: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
    };

    request.tenant = activeTenant;
    this.tenantContext.set(activeTenant);
    return true;
  }

  private readHeader(
    request: TenantAwareRequest,
    name: string,
  ): string | undefined {
    const value = request.headers[name];
    const normalized = Array.isArray(value) ? value[0] : value;
    const trimmed = normalized?.trim();
    return trimmed ? trimmed : undefined;
  }
}
