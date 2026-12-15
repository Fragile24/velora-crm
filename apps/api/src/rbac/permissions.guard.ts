import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { readSessionToken } from '../auth/session.util.js';
import { SessionService } from '../auth/session.service.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import { PlatformLaunchService } from '../platform-admin/platform-launch.service.js';
import type { TenantAwareRequest } from '../tenancy/current-tenant.decorator.js';
import { PUBLIC_TENANT_KEY } from '../tenancy/public-tenant.decorator.js';
import {
  type ActiveActor,
  TenantContextService,
} from '../tenancy/tenant-context.service.js';
import {
  type Permission,
  resolveEffectivePermissions,
} from './permissions.constants.js';
import {
  REQUIRED_PERMISSIONS_KEY,
  SKIP_PERMISSIONS_KEY,
} from './require-permissions.decorator.js';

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
      avatarUrl: true,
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
    private readonly sessionService: SessionService,
    @Optional() private readonly launchService?: PlatformLaunchService,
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

    const token = readSessionToken(request.headers);
    if (!token) {
      throw new UnauthorizedException('Sign in required');
    }

    const session = await this.sessionService.resolveToken(token);

    const member = await this.tenantDb.withTenant((tx, tenantId) =>
      tx.tenantMember.findUnique({
        where: {
          tenantId_userId: {
            tenantId,
            userId: session.session.userId,
          },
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

    const actor = this.toActiveActor(member, session.session.id);

    if (
      this.launchService &&
      !isPlatformAdmin(actor.email) &&
      !(await this.launchService.isSiteReleased())
    ) {
      throw new ServiceUnavailableException(
        'Velora CRM is launching soon. Check back shortly.',
      );
    }

    request.actor = actor;
    this.tenantContext.setActor(actor);

    if (skipPermissions) {
      return true;
    }

    if (requiredPermissions.length === 0) {
      throw new ForbiddenException('Route is missing explicit permission policy');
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

  private toActiveActor(
    member: {
      id: string;
      userId: string;
      role: ActiveActor['baseRole'];
      status: ActiveActor['status'];
      organizationRoleId: string | null;
      user: {
        id: string;
        name: string;
        email: string;
        avatarUrl: string | null;
        preferredLocale: string | null;
      };
      organizationRole: {
        id: string;
        name: string;
        slug: string;
        isSystem: boolean;
        permissions: string[];
      } | null;
    },
    sessionId: string,
  ): ActiveActor {
    const permissions = resolveEffectivePermissions(
      member.role,
      member.organizationRole?.permissions,
    );
    return {
      userId: member.user.id,
      memberId: member.id,
      email: member.user.email,
      name: member.user.name,
      avatarUrl: member.user.avatarUrl,
      preferredLocale: member.user.preferredLocale ?? null,
      baseRole: member.role,
      status: member.status,
      organizationRoleId:
        member.organizationRole?.id ?? member.organizationRoleId,
      roleName:
        member.organizationRole?.name ??
        member.role.charAt(0) + member.role.slice(1).toLowerCase(),
      roleSlug: member.organizationRole?.slug ?? member.role.toLowerCase(),
      isSystemRole: member.organizationRole?.isSystem ?? true,
      permissions,
      sessionId,
    };
  }
}
