import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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

    const tenant = await this.tenantsRepository.createWithOptionalOwner({
      ...input,
      name,
      slug,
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
