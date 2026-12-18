import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { MemberRole } from '../generated/prisma/client.js';
import {
  ALL_PERMISSIONS,
  normalizePermissions,
  PERMISSION_CATALOG,
  PERMISSION_SET,
  ROLE_RANK,
  type PermissionGroupDefinition,
} from '../rbac/permissions.constants.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type {
  CreateRoleDto,
  OrganizationRoleResponseDto,
  UpdateRoleDto,
} from './dto/role.dto.js';
import { AUDIT_ACTIONS } from './organization.constants.js';
import { OrganizationRepository } from './organization.repository.js';

const RESERVED_SLUGS = new Set(['owner', 'admin', 'member', 'viewer']);
const ALLOWED_CUSTOM_BASE_ROLES = new Set<MemberRole>([
  'ADMIN',
  'MEMBER',
  'VIEWER',
]);

function toRoleSlug(name: string): string {
  return name
    .replace(/[đĐ]/g, 'd')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class OrganizationRolesService {
  constructor(private readonly repository: OrganizationRepository) {}

  async listRoles(): Promise<{
    roles: OrganizationRoleResponseDto[];
    catalog: readonly PermissionGroupDefinition[];
  }> {
    const roles = await this.repository.listRoles();
    return {
      roles: roles.map((role) => this.toResponse(role)),
      catalog: PERMISSION_CATALOG,
    };
  }

  async createRole(
    rawInput: CreateRoleDto,
    actor?: ActiveActor,
  ): Promise<OrganizationRoleResponseDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as CreateRoleDto);
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (!name || name.length < 2 || name.length > 60) {
      throw new BadRequestException(
        'Role name must be between 2 and 60 characters',
      );
    }

    const slug = toRoleSlug(name);
    if (!slug || RESERVED_SLUGS.has(slug)) {
      throw new BadRequestException(
        `Role name "${name}" conflicts with a reserved system role`,
      );
    }

    const baseRole: MemberRole = input.baseRole ?? 'MEMBER';
    if (!ALLOWED_CUSTOM_BASE_ROLES.has(baseRole)) {
      throw new BadRequestException(
        'Custom roles must use ADMIN, MEMBER, or VIEWER as their base tier',
      );
    }

    if (actor) {
      if (baseRole === 'ADMIN' && actor.baseRole !== 'OWNER') {
        throw new ForbiddenException(
          'Only an Owner can create custom roles with the Admin tier',
        );
      }
      if (ROLE_RANK[baseRole] > ROLE_RANK[actor.baseRole]) {
        throw new ForbiddenException(
          'You cannot create a role higher than your own workspace tier',
        );
      }
    }

    const permissions = this.validatePermissions(input.permissions);
    this.assertCanGrantPermissions(actor, permissions);

    const description =
      typeof input.description === 'string'
        ? input.description.trim().slice(0, 300) || null
        : null;

    const created = await this.repository.createRole(
      {
        name,
        slug,
        description,
        baseRole,
        permissions,
      },
      {
        actorId: actor?.userId ?? null,
        action: AUDIT_ACTIONS.ROLE_CREATED,
        targetType: 'ROLE',
        metadata: { baseRole, permissionsCount: permissions.length },
      },
    );

    return this.toResponse(created);
  }

  async updateRole(
    roleId: string,
    rawInput: UpdateRoleDto,
    actor?: ActiveActor,
  ): Promise<OrganizationRoleResponseDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as UpdateRoleDto);
    const existing = await this.repository.findRoleById(roleId);
    if (!existing) {
      throw new NotFoundException('Role not found');
    }

    if (existing.isSystem) {
      throw new ForbiddenException(
        'System roles and their default permissions cannot be modified',
      );
    }

    if (actor) {
      if (existing.baseRole === 'ADMIN' && actor.baseRole !== 'OWNER') {
        throw new ForbiddenException(
          'Only an Owner can modify Admin-tier role permissions',
        );
      }
      if (ROLE_RANK[existing.baseRole] > ROLE_RANK[actor.baseRole]) {
        throw new ForbiddenException(
          'You cannot modify a role higher than your own workspace tier',
        );
      }
      this.assertCanGrantPermissions(actor, existing.permissions);
    }

    const data: {
      name?: string;
      slug?: string;
      description?: string | null;
      permissions?: string[];
    } = {};

    if (input.name !== undefined) {
      if (typeof input.name !== 'string') {
        throw new BadRequestException('Role name must be a string');
      }
      const name = input.name.trim();
      if (!name || name.length < 2 || name.length > 60) {
        throw new BadRequestException(
          'Role name must be between 2 and 60 characters',
        );
      }
      const slug = toRoleSlug(name);
      if (!slug || RESERVED_SLUGS.has(slug)) {
        throw new BadRequestException(
          `Role name "${name}" conflicts with a reserved system role`,
        );
      }
      data.name = name;
      data.slug = slug;
    }

    if (input.description !== undefined) {
      if (input.description !== null && typeof input.description !== 'string') {
        throw new BadRequestException('Role description must be a string');
      }
      data.description = input.description?.trim().slice(0, 300) || null;
    }

    if (input.permissions !== undefined) {
      const nextPermissions = this.validatePermissions(input.permissions);
      this.assertCanGrantPermissions(actor, nextPermissions);
      data.permissions = nextPermissions;
    }

    const updated = await this.repository.updateRole(roleId, data, {
      actorId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.ROLE_UPDATED,
      targetType: 'ROLE',
      metadata: {
        permissionsCount: data.permissions?.length ?? existing.permissions.length,
      },
    });

    return this.toResponse(updated);
  }

  async deleteRole(
    roleId: string,
    actor?: ActiveActor,
  ): Promise<{ deletedId: string }> {
    const existing = await this.repository.findRoleById(roleId);
    if (!existing) {
      throw new NotFoundException('Role not found');
    }

    if (existing.isSystem) {
      throw new BadRequestException('System roles cannot be deleted');
    }

    if (actor) {
      if (existing.baseRole === 'ADMIN' && actor.baseRole !== 'OWNER') {
        throw new ForbiddenException(
          'Only an Owner can delete Admin-tier custom roles',
        );
      }
      if (ROLE_RANK[existing.baseRole] > ROLE_RANK[actor.baseRole]) {
        throw new ForbiddenException(
          'You cannot delete a role higher than your own workspace tier',
        );
      }
      this.assertCanGrantPermissions(actor, existing.permissions);
    }

    if (existing._count.members > 0) {
      throw new ConflictException(
        `Cannot delete "${existing.name}" while ${existing._count.members} member(s) are assigned to it`,
      );
    }

    const pendingInvites =
      typeof this.repository.countPendingInvitationsForRole === 'function'
        ? await this.repository.countPendingInvitationsForRole(roleId)
        : 0;
    if (pendingInvites > 0) {
      throw new ConflictException(
        `Cannot delete "${existing.name}" while ${pendingInvites} pending invitation(s) reference it. Revoke them first.`,
      );
    }

    await this.repository.deleteRole(roleId, {
      actorId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.ROLE_DELETED,
      targetType: 'ROLE',
    });

    return { deletedId: roleId };
  }

  private assertCanGrantPermissions(
    actor: ActiveActor | undefined,
    permissions: readonly string[],
  ): void {
    if (!actor || actor.baseRole === 'OWNER') return;
    const held = new Set<string>(actor.permissions);
    const missing = permissions.filter((permission) => !held.has(permission));
    if (missing.length > 0) {
      throw new ForbiddenException(
        'You cannot grant or manage permissions that your own role does not hold',
      );
    }
  }

  private validatePermissions(input: unknown): string[] {
    if (!Array.isArray(input)) {
      throw new BadRequestException('permissions must be an array of strings');
    }
    const invalid = input.filter(
      (item) => typeof item !== 'string' || !PERMISSION_SET.has(item),
    );
    if (invalid.length > 0) {
      throw new BadRequestException(
        `Unknown permission(s): ${invalid.join(', ')}`,
      );
    }
    return normalizePermissions(input as string[]);
  }

  private toResponse(role: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    isSystem: boolean;
    baseRole: MemberRole;
    permissions: string[];
    _count: { members: number };
    createdAt: Date;
    updatedAt: Date;
  }): OrganizationRoleResponseDto {
    const permissions =
      role.baseRole === 'OWNER'
        ? [...ALL_PERMISSIONS]
        : normalizePermissions(role.permissions);

    return {
      id: role.id,
      name: role.name,
      slug: role.slug,
      description: role.description,
      isSystem: role.isSystem,
      baseRole: role.baseRole,
      permissions,
      memberCount: role._count.members,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }
}
