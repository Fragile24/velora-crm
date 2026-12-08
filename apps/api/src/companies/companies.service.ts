import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
  parseSortOrder,
} from '../common/pagination/pagination.util.js';
import type {
  CompanyType,
  Prisma,
} from '../generated/prisma/client.js';
import { CompaniesRepository } from './companies.repository.js';
import {
  COMPANY_MASS_UPDATABLE_FIELDS,
  COMPANY_SORT_FIELDS,
  COMPANY_TYPES,
  type CompanySortField,
} from './companies.constants.js';
import { serializeCompaniesExport } from './companies.export.js';
import type {
  BulkCompanyTargetDto,
  ExportCompaniesDto,
  MassDeleteCompaniesDto,
  MassUpdateCompaniesDto,
  ResolvedBulkTarget,
} from './dto/company-bulk.dto.js';
import {
  parseCompanyFilterParams,
  parseCompanyListQuery,
} from './dto/company-query.dto.js';
import {
  type CompanyResponseDto,
  toCompanyResponse,
} from './dto/company-response.dto.js';
import type {
  CreateCompanyDto,
  UpdateCompanyDto,
} from './dto/create-company.dto.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class CompaniesService {
  constructor(private readonly companiesRepository: CompaniesRepository) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<PaginatedResponse<CompanyResponseDto>> {
    const query = parseCompanyListQuery(rawQuery);
    const { items, total } =
      await this.companiesRepository.findManyPaginated(query);
    return buildPaginatedResponse(
      items.map(toCompanyResponse),
      total,
      query.page,
      query.pageSize,
    );
  }

  async findOne(id: string): Promise<CompanyResponseDto> {
    const company = await this.companiesRepository.findById(id);
    if (!company) {
      throw new NotFoundException('Company not found');
    }
    return toCompanyResponse(company);
  }

  async create(input: CreateCompanyDto): Promise<CompanyResponseDto> {
    const normalized = this.normalizeCompanyPayload(input, true);
    const company = await this.companiesRepository.create(
      normalized as CreateCompanyDto,
    );
    return toCompanyResponse(company);
  }

  async update(
    id: string,
    input: UpdateCompanyDto,
  ): Promise<CompanyResponseDto> {
    const normalized = this.normalizeCompanyPayload(input, false);
    const company = await this.companiesRepository.update(id, normalized);
    return toCompanyResponse(company);
  }

  remove(id: string) {
    return this.companiesRepository.remove(id);
  }

  async massUpdate(
    dto: MassUpdateCompaniesDto,
  ): Promise<{ updatedCount: number }> {
    const target = this.resolveBulkTarget(dto);

    if (!COMPANY_MASS_UPDATABLE_FIELDS.includes(dto.field)) {
      throw new BadRequestException(
        `Field "${String(dto.field)}" is not allowed for mass update`,
      );
    }

    const patch: Prisma.CompanyUncheckedUpdateManyInput = {};
    let ownerIdToVerify: string | null | undefined;

    switch (dto.field) {
      case 'type': {
        if (
          typeof dto.value !== 'string' ||
          !COMPANY_TYPES.includes(dto.value as CompanyType)
        ) {
          throw new BadRequestException('Invalid company type value');
        }
        patch.type = dto.value as CompanyType;
        break;
      }
      case 'ownerId': {
        const ownerId = this.normalizeOptionalString(dto.value);
        patch.ownerId = ownerId ?? null;
        ownerIdToVerify = ownerId;
        break;
      }
      case 'industry':
      case 'country':
      case 'city':
      case 'state': {
        patch[dto.field] = this.normalizeOptionalString(dto.value) ?? null;
        break;
      }
    }

    return this.companiesRepository.massUpdate(target, patch, ownerIdToVerify);
  }

  massDelete(
    dto: MassDeleteCompaniesDto,
  ): Promise<{ deletedCount: number }> {
    const target = this.resolveBulkTarget(dto);
    return this.companiesRepository.massDelete(target);
  }

  async exportCompanies(dto: ExportCompaniesDto) {
    const format = dto.format === 'json' ? 'json' : 'csv';
    const target: ResolvedBulkTarget = dto.ids?.length
      ? { ids: this.dedupeIds(dto.ids) }
      : { filters: parseCompanyFilterParams(dto.filters) };

    const sortBy: CompanySortField = COMPANY_SORT_FIELDS.includes(
      dto.sortBy as CompanySortField,
    )
      ? (dto.sortBy as CompanySortField)
      : 'createdAt';
    const sortOrder = parseSortOrder(dto.sortOrder);

    const companies = await this.companiesRepository.findForExport(
      target,
      sortBy,
      sortOrder,
    );
    return serializeCompaniesExport(
      companies.map(toCompanyResponse),
      format,
      dto.columns,
    );
  }

  private resolveBulkTarget(dto: BulkCompanyTargetDto): ResolvedBulkTarget {
    if (dto.selectAllMatching) {
      return { filters: parseCompanyFilterParams(dto.filters) };
    }
    const ids = this.dedupeIds(dto.ids ?? []);
    if (ids.length === 0) {
      throw new BadRequestException(
        'Select at least one company or enable selectAllMatching',
      );
    }
    return { ids };
  }

  private dedupeIds(ids: string[]): string[] {
    return [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  }

  private normalizeOptionalString(value: unknown): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }

  private normalizeOptionalNumber(
    value: unknown,
    fieldName: string,
    integerOnly = false,
  ): number | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new BadRequestException(`${fieldName} must be a non-negative number`);
    }
    return integerOnly ? Math.round(parsed) : parsed;
  }

  private normalizeCompanyPayload(
    input: UpdateCompanyDto,
    requireCoreFields: boolean,
  ): UpdateCompanyDto {
    const name = this.normalizeOptionalString(input.name);

    if (requireCoreFields) {
      if (!name) throw new BadRequestException('Company Name is required');
    } else if (input.name !== undefined && !name) {
      throw new BadRequestException('Company Name cannot be empty');
    }

    if (input.type !== undefined && !COMPANY_TYPES.includes(input.type)) {
      throw new BadRequestException('Invalid Company Type');
    }

    const emailValue = this.normalizeOptionalString(input.email);
    const email =
      emailValue === null ? null : emailValue?.toLowerCase();
    if (input.email !== undefined && email && !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('Email must be a valid email address');
    }

    const domainValue = this.normalizeOptionalString(input.domain);

    return {
      ownerId: this.normalizeOptionalString(input.ownerId),
      name: name ?? undefined,
      domain:
        domainValue === null ? null : domainValue?.toLowerCase(),
      type: input.type,
      industry: this.normalizeOptionalString(input.industry),
      email,
      phone: this.normalizeOptionalString(input.phone),
      fax: this.normalizeOptionalString(input.fax),
      website: this.normalizeOptionalString(input.website),
      noOfEmployees: this.normalizeOptionalNumber(
        input.noOfEmployees,
        'No. of Employees',
        true,
      ),
      annualRevenue: this.normalizeOptionalNumber(
        input.annualRevenue,
        'Annual Revenue',
        false,
      ),
      country: this.normalizeOptionalString(input.country),
      building: this.normalizeOptionalString(input.building),
      street: this.normalizeOptionalString(input.street),
      city: this.normalizeOptionalString(input.city),
      state: this.normalizeOptionalString(input.state),
      zipCode: this.normalizeOptionalString(input.zipCode),
      coordinates: this.normalizeOptionalString(input.coordinates),
      description: this.normalizeOptionalString(input.description),
    };
  }
}
