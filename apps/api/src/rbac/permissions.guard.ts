import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantDbService } from '../database/tenant-db.service.js';
import type { TenantAwareRequest } from '../tenancy/current-tenant.decorator.js';
import { PUBLIC_TENANT_KEY } from '../tenancy/public-tenant.decorator.js';
import {
  type ActiveActor,
  TenantContextService,
} from '../tenancy/tenant-context.service.js';
import {
  type Permission,
  resolveEffectivePermissions,
  ROLE_RANK,
} from './permissions.constants.js';
import {
  REQUIRED_PERMISSIONS_KEY,
  SKIP_PERMISSIONS_KEY,
} from './require-permissions.decorator.js';

export const USER_ID_HEADER = 'x-user-id';

const MEMBER_SELECT = {
  id: true,
  userId: true,
  role: true,
  status: true,
  organizationRoleId: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      preferredLocale: true,
    },
  },
  organizationRole: {
    select: {
      id: true,
      name: true,
      slug: true,
      isSystem: true,
      permissions: true,
    },
  },
} as const;

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tenantDb: TenantDbService,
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
    if (!request.tenant) {
      throw new UnauthorizedException('Tenant context is required');
    }

    const requiredPermissions =
      this.reflector.getAllAndOverride<Permission[]>(REQUIRED_PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    const skipPermissions = this.reflector.getAllAndOverride<boolean>(
      SKIP_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    const requestedUserId = this.readHeader(request, USER_ID_HEADER);
    const actor = await this.resolveActor(requestedUserId);

    if (actor) {
      request.actor = actor;
      this.tenantContext.setActor(actor);
    }

    if (skipPermissions || requiredPermissions.length === 0) {
      return true;
    }

    if (!actor) {
      throw new ForbiddenException(
        'No active organization member found to authorize this action',
      );
    }

    const actorPermissions = new Set<string>(actor.permissions);
    const missing = requiredPermissions.filter(
      (permission) => !actorPermissions.has(permission),
    );
    if (missing.length > 0) {
      throw new ForbiddenException(
        `Missing required permission: ${missing.join(', ')}`,
      );
    }

    return true;
  }

  private async resolveActor(
    requestedUserId: string | undefined,
  ): Promise<ActiveActor | null> {
    if (requestedUserId) {
      const member = await this.tenantDb.withTenant((tx, tenantId) =>
        tx.tenantMember.findUnique({
          where: {
            tenantId_userId: { tenantId, userId: requestedUserId },
          },
          select: MEMBER_SELECT,
        }),
      );

      if (!member) {
        throw new ForbiddenException(
          'User is not a member of this organization',
        );
      }

      if (member.status !== 'ACTIVE') {
        throw new ForbiddenException(
          'Your membership in this organization is suspended',
        );
      }

      return this.toActiveActor(member);
    }

    if (process.env.ENFORCE_STRICT_ACTOR === 'true') {
      throw new UnauthorizedException(
        `Missing "${USER_ID_HEADER}" header for organization authorization`,
      );
    }

    const activeMembers = await this.tenantDb.withTenant((tx, tenantId) =>
      tx.tenantMember.findMany({
        where: { tenantId, status: 'ACTIVE' },
        select: MEMBER_SELECT,
        orderBy: { createdAt: 'asc' },
      }),
    );

    if (activeMembers.length === 0) {
      return null;
    }

    const highest = [...activeMembers].sort(
      (a, b) => ROLE_RANK[b.role] - ROLE_RANK[a.role],
    )[0];

    return this.toActiveActor(highest);
  }

  private toActiveActor(member: {
    id: string;
    userId: string;
    role: ActiveActor['baseRole'];
    status: ActiveActor['status'];
    organizationRoleId: string | null;
    user: {
      id: string;
      name: string;
      email: string;
      preferredLocale: string | null;
    };
    organizationRole: {
      id: string;
      name: string;
      slug: string;
      isSystem: boolean;
      permissions: string[];
    } | null;
  }): ActiveActor {
    const permissions = resolveEffectivePermissions(
      member.role,
      member.organizationRole?.permissions,
    );
    return {
      userId: member.user.id,
      memberId: member.id,
      email: member.user.email,
      name: member.user.name,
      preferredLocale: member.user.preferredLocale ?? null,
      baseRole: member.role,
      status: member.status,
      organizationRoleId: member.organizationRole?.id ?? member.organizationRoleId,
      roleName:
        member.organizationRole?.name ??
        member.role.charAt(0) + member.role.slice(1).toLowerCase(),
      roleSlug: member.organizationRole?.slug ?? member.role.toLowerCase(),
      isSystemRole: member.organizationRole?.isSystem ?? true,
      permissions,
    };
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
