import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  isValidTimezone,
  SUPPORTED_CURRENCY_SET,
  SUPPORTED_LOCALE_SET,
} from '../organization/organization.constants.js';
import type { CreateTenantDto } from './dto/create-tenant.dto.js';
import {
  type TenantResponseDto,
  toTenantResponse,
} from './dto/tenant-response.dto.js';
import { TenantsRepository } from './tenants.repository.js';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

  async findAllActive(): Promise<TenantResponseDto[]> {
    const tenants = await this.tenantsRepository.findAllActive();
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

  async create(input: CreateTenantDto): Promise<TenantResponseDto> {
    const name = input.name?.trim();
    const slug = input.slug?.trim().toLowerCase();

    if (!name) {
      throw new BadRequestException('Tenant name is required');
    }
    if (!slug || !SLUG_PATTERN.test(slug)) {
      throw new BadRequestException(
        'Tenant slug must contain lowercase letters, numbers, and hyphens only',
      );
    }

    const defaultLocale = input.defaultLocale?.trim().toLowerCase() || 'en';
    if (!SUPPORTED_LOCALE_SET.has(defaultLocale)) {
      throw new BadRequestException(
        `Unsupported language locale "${defaultLocale}"`,
      );
    }

    const timezone = input.timezone?.trim() || 'UTC';
    if (!isValidTimezone(timezone)) {
      throw new BadRequestException(`Invalid IANA timezone "${timezone}"`);
    }

    const defaultCurrency = input.defaultCurrency?.trim().toUpperCase() || 'USD';
    if (!SUPPORTED_CURRENCY_SET.has(defaultCurrency)) {
      throw new BadRequestException(
        `Unsupported currency "${defaultCurrency}"`,
      );
    }

    const tenant = await this.tenantsRepository.createWithOptionalOwner({
      ...input,
      plan: 'FREE',
      name,
      slug,
      defaultLocale,
      timezone,
      defaultCurrency,
      industry: input.industry?.trim() || undefined,
      website: input.website?.trim() || undefined,
      ownerEmail: input.ownerEmail?.trim().toLowerCase(),
      ownerName: input.ownerName?.trim(),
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
