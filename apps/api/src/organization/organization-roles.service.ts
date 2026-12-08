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
    input: CreateRoleDto,
    actor?: ActiveActor,
  ): Promise<OrganizationRoleResponseDto> {
    const name = input.name?.trim();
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

    if (baseRole === 'ADMIN' && actor && actor.baseRole !== 'OWNER') {
      throw new ForbiddenException(
        'Only an Owner can create custom roles with the Admin tier',
      );
    }

    const permissions = this.validatePermissions(input.permissions);

    const created = await this.repository.createRole(
      {
        name,
        slug,
        description: input.description?.trim() || null,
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
    input: UpdateRoleDto,
    actor?: ActiveActor,
  ): Promise<OrganizationRoleResponseDto> {
    const existing = await this.repository.findRoleById(roleId);
    if (!existing) {
      throw new NotFoundException('Role not found');
    }

    if (existing.isSystem && existing.baseRole === 'OWNER') {
      throw new ForbiddenException('Owner role permissions cannot be modified');
    }

    if (
      existing.baseRole === 'ADMIN' &&
      actor &&
      actor.baseRole !== 'OWNER'
    ) {
      throw new ForbiddenException(
        'Only an Owner can modify Admin-tier role permissions',
      );
    }

    const data: {
      name?: string;
      slug?: string;
      description?: string | null;
      permissions?: string[];
    } = {};

    if (input.name !== undefined) {
      if (existing.isSystem) {
        throw new BadRequestException('System roles cannot be renamed');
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
      data.description = input.description?.trim() || null;
    }

    if (input.permissions !== undefined) {
      data.permissions = this.validatePermissions(input.permissions);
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

    if (existing._count.members > 0) {
      throw new ConflictException(
        `Cannot delete "${existing.name}" while ${existing._count.members} member(s) are assigned to it`,
      );
    }

    await this.repository.deleteRole(roleId, {
      actorId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.ROLE_DELETED,
      targetType: 'ROLE',
    });

    return { deletedId: roleId };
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
