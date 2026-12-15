import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { normalizeOptionalHttpUrl } from '../common/validation/url.util.js';
import {
  isValidTimezone,
  SUPPORTED_CURRENCY_SET,
  SUPPORTED_LOCALE_SET,
} from '../organization/organization.constants.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { CreateTenantDto } from './dto/create-tenant.dto.js';
import {
  type TenantResponseDto,
  toTenantResponse,
} from './dto/tenant-response.dto.js';
import { TenantsRepository } from './tenants.repository.js';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_TENANT_NAME_LENGTH = 120;
const MAX_TENANT_SLUG_LENGTH = 64;
const MAX_INDUSTRY_LENGTH = 100;

export interface TenantMemberResponseDto {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  organizationRoleId: string | null;
  roleName: string;
  roleSlug: string;
  isSystemRole: boolean;
  jobTitle: string | null;
  department: string | null;
  preferredLocale: string | null;
  joinedAt: Date;
}

@Injectable()
export class TenantsService {
  constructor(private readonly tenantsRepository: TenantsRepository) {}

  async findAllActiveForUser(userId: string): Promise<TenantResponseDto[]> {
    const tenants = await this.tenantsRepository.findAllActiveForUser(userId);
    return tenants.map(toTenantResponse);
  }

  async findMembers(): Promise<TenantMemberResponseDto[]> {
    const members = await this.tenantsRepository.findMembersForActiveTenant();
    return members.map((member) => ({
      id: member.id,
      userId: member.user.id,
      name: member.user.name,
      email: member.user.email,
      role: member.role,
      status: member.status,
      organizationRoleId: member.organizationRole?.id ?? member.organizationRoleId,
      roleName:
        member.organizationRole?.name ??
        member.role.charAt(0) + member.role.slice(1).toLowerCase(),
      roleSlug: member.organizationRole?.slug ?? member.role.toLowerCase(),
      isSystemRole: member.organizationRole?.isSystem ?? true,
      jobTitle: member.jobTitle,
      department: member.department,
      preferredLocale: member.user.preferredLocale,
      joinedAt: member.createdAt,
    }));
  }

  async create(
    input: CreateTenantDto,
    actor: ActiveActor,
  ): Promise<TenantResponseDto> {
    const dto =
      input && typeof input === 'object' && !Array.isArray(input)
        ? input
        : ({} as CreateTenantDto);
    const name = typeof dto.name === 'string' ? dto.name.trim() : '';
    const slug =
      typeof dto.slug === 'string' ? dto.slug.trim().toLowerCase() : '';

    if (!name || name.length > MAX_TENANT_NAME_LENGTH) {
      throw new BadRequestException(
        `Tenant name must be between 1 and ${MAX_TENANT_NAME_LENGTH} characters`,
      );
    }
    if (
      !slug ||
      slug.length > MAX_TENANT_SLUG_LENGTH ||
      !SLUG_PATTERN.test(slug)
    ) {
      throw new BadRequestException(
        'Tenant slug must contain lowercase letters, numbers, and hyphens only',
      );
    }

    const rawLocale =
      typeof dto.defaultLocale === 'string' ? dto.defaultLocale.trim() : '';
    const defaultLocale = rawLocale.toLowerCase() || 'en';
    if (!SUPPORTED_LOCALE_SET.has(defaultLocale)) {
      throw new BadRequestException(
        `Unsupported language locale "${defaultLocale}"`,
      );
    }

    const timezone =
      typeof dto.timezone === 'string' && dto.timezone.trim()
        ? dto.timezone.trim()
        : 'UTC';
    if (!isValidTimezone(timezone)) {
      throw new BadRequestException(`Invalid IANA timezone "${timezone}"`);
    }

    const rawCurrency =
      typeof dto.defaultCurrency === 'string' ? dto.defaultCurrency.trim() : '';
    const defaultCurrency = rawCurrency.toUpperCase() || 'USD';
    if (!SUPPORTED_CURRENCY_SET.has(defaultCurrency)) {
      throw new BadRequestException(
        `Unsupported currency "${defaultCurrency}"`,
      );
    }

    const website = normalizeOptionalHttpUrl(dto.website, 'Website') ?? undefined;
    const industry =
      typeof dto.industry === 'string'
        ? dto.industry.trim().slice(0, MAX_INDUSTRY_LENGTH) || undefined
        : undefined;

    const tenant = await this.tenantsRepository.createForExistingOwner({
      plan: 'FREE',
      name,
      slug,
      defaultLocale,
      timezone,
      defaultCurrency,
      industry,
      website,
      ownerUserId: actor.userId,
    });

    return toTenantResponse(tenant);
  }

  async findById(id: string): Promise<TenantResponseDto> {
    const tenant = await this.tenantsRepository.findById(id);
    if (!tenant) {
      throw new NotFoundException('Tenant workspace not found');
    }
    return toTenantResponse(tenant);
  }
}
