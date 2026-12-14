import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
  parseSortOrder,
} from '../common/pagination/pagination.util.js';
import { normalizeOptionalAvatarUrl } from '../common/validation/url.util.js';
import type {
  LeadRating,
  LeadSource,
  LeadStatus,
  Prisma,
} from '../generated/prisma/client.js';
import type { CreateLeadDto, UpdateLeadDto } from './dto/create-lead.dto.js';
import type {
  BulkLeadTargetDto,
  ExportLeadsDto,
  MassDeleteLeadsDto,
  MassEmailLeadsDto,
  MassUpdateLeadsDto,
  ResolvedBulkTarget,
} from './dto/lead-bulk.dto.js';
import {
  parseLeadFilterParams,
  parseLeadListQuery,
} from './dto/lead-query.dto.js';
import {
  type LeadResponseDto,
  type MassEmailResponseDto,
  toLeadResponse,
} from './dto/lead-response.dto.js';
import {
  LEAD_MASS_UPDATABLE_FIELDS,
  LEAD_RATINGS,
  LEAD_SORT_FIELDS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadSortField,
} from './leads.constants.js';
import { serializeLeadsExport } from './leads.export.js';
import { LeadsRepository } from './leads.repository.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class LeadsService {
  constructor(
    private readonly leadsRepository: LeadsRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
  ) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<PaginatedResponse<LeadResponseDto>> {
    const query = parseLeadListQuery(rawQuery);
    const { items, total } =
      await this.leadsRepository.findManyPaginated(query);
    return buildPaginatedResponse(
      items.map(toLeadResponse),
      total,
      query.page,
      query.pageSize,
    );
  }

  async findOne(id: string): Promise<LeadResponseDto> {
    const lead = await this.leadsRepository.findById(id);
    if (!lead) {
      throw new NotFoundException('Lead not found');
    }
    return toLeadResponse(lead);
  }

  async create(input: CreateLeadDto): Promise<LeadResponseDto> {
    const normalized = this.normalizeLeadPayload(input, true);
    const run = async () => {
      await this.entitlements?.assertRecordCapacity(1);
      return this.leadsRepository.create(normalized as CreateLeadDto);
    };
    const lead =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('records', run)
        : await run();
    return toLeadResponse(lead);
  }

  async update(id: string, input: UpdateLeadDto): Promise<LeadResponseDto> {
    const normalized = this.normalizeLeadPayload(input, false);
    const lead = await this.leadsRepository.update(id, normalized);
    return toLeadResponse(lead);
  }

  remove(id: string) {
    return this.leadsRepository.remove(id);
  }

  async massUpdate(dto: MassUpdateLeadsDto): Promise<{ updatedCount: number }> {
    const target = this.resolveBulkTarget(dto);

    if (!LEAD_MASS_UPDATABLE_FIELDS.includes(dto.field)) {
      throw new BadRequestException(
        `Field "${String(dto.field)}" is not allowed for mass update`,
      );
    }

    const patch: Prisma.LeadUncheckedUpdateManyInput = {};
    let ownerIdToVerify: string | null | undefined;

    switch (dto.field) {
      case 'leadStatus': {
        if (
          typeof dto.value !== 'string' ||
          !LEAD_STATUSES.includes(dto.value as LeadStatus)
        ) {
          throw new BadRequestException('Invalid lead status value');
        }
        patch.leadStatus = dto.value as LeadStatus;
        break;
      }
      case 'leadSource': {
        if (
          dto.value !== null &&
          (typeof dto.value !== 'string' ||
            !LEAD_SOURCES.includes(dto.value as LeadSource))
        ) {
          throw new BadRequestException('Invalid lead source value');
        }
        patch.leadSource = dto.value as LeadSource | null;
        break;
      }
      case 'rating': {
        if (
          dto.value !== null &&
          (typeof dto.value !== 'string' ||
            !LEAD_RATINGS.includes(dto.value as LeadRating))
        ) {
          throw new BadRequestException('Invalid lead rating value');
        }
        patch.rating = dto.value as LeadRating | null;
        break;
      }
      case 'emailOptOut': {
        if (typeof dto.value !== 'boolean') {
          throw new BadRequestException('emailOptOut must be a boolean');
        }
        patch.emailOptOut = dto.value;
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

    return this.leadsRepository.massUpdate(target, patch, ownerIdToVerify);
  }

  massDelete(dto: MassDeleteLeadsDto): Promise<{ deletedCount: number }> {
    const target = this.resolveBulkTarget(dto);
    return this.leadsRepository.massDelete(target);
  }

  async massEmail(dto: MassEmailLeadsDto): Promise<MassEmailResponseDto> {
    const target = this.resolveBulkTarget(dto);
    const subject = dto.subject?.trim();
    const body = dto.body?.trim();

    if (!subject) {
      throw new BadRequestException('Email subject is required');
    }
    if (!body) {
      throw new BadRequestException('Email body is required');
    }

    const log = await this.leadsRepository.findForMassEmailAndRecordLog(
      target,
      subject,
      body,
      dto.sentById,
    );

    return {
      logId: log.id,
      recipientCount: log.recipientCount,
      skippedOptOutCount: log.skippedOptOutCount,
      skippedNoEmailCount: log.skippedNoEmailCount,
      subject: log.subject,
      sentAt: log.createdAt,
    };
  }

  async exportLeads(dto: ExportLeadsDto) {
    const format = dto.format === 'json' ? 'json' : 'csv';
    const target: ResolvedBulkTarget = dto.ids?.length
      ? { ids: this.dedupeIds(dto.ids) }
      : { filters: parseLeadFilterParams(dto.filters) };

    const sortBy: LeadSortField = LEAD_SORT_FIELDS.includes(
      dto.sortBy as LeadSortField,
    )
      ? (dto.sortBy as LeadSortField)
      : 'createdAt';
    const sortOrder = parseSortOrder(dto.sortOrder);

    const leads = await this.leadsRepository.findForExport(
      target,
      sortBy,
      sortOrder,
    );
    return serializeLeadsExport(leads.map(toLeadResponse), format, dto.columns);
  }

  private resolveBulkTarget(dto: BulkLeadTargetDto): ResolvedBulkTarget {
    if (dto.selectAllMatching) {
      return { filters: parseLeadFilterParams(dto.filters) };
    }
    const ids = this.dedupeIds(dto.ids ?? []);
    if (ids.length === 0) {
      throw new BadRequestException(
        'Select at least one lead or enable selectAllMatching',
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
      throw new BadRequestException(
        `${fieldName} must be a non-negative number`,
      );
    }
    return integerOnly ? Math.round(parsed) : parsed;
  }

  private normalizeLeadPayload(
    input: UpdateLeadDto,
    requireCoreFields: boolean,
  ): UpdateLeadDto {
    const company = this.normalizeOptionalString(input.company);
    const lastName = this.normalizeOptionalString(input.lastName);

    if (requireCoreFields) {
      if (!company) throw new BadRequestException('Company is required');
      if (!lastName) throw new BadRequestException('Last Name is required');
    } else {
      if (input.company !== undefined && !company) {
        throw new BadRequestException('Company cannot be empty');
      }
      if (input.lastName !== undefined && !lastName) {
        throw new BadRequestException('Last Name cannot be empty');
      }
    }

    const email =
      this.normalizeOptionalString(input.email)?.toLowerCase() ??
      (input.email === undefined ? undefined : null);
    const secondaryEmail =
      this.normalizeOptionalString(input.secondaryEmail)?.toLowerCase() ??
      (input.secondaryEmail === undefined ? undefined : null);

    if (email && !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('Email must be a valid email address');
    }
    if (secondaryEmail && !EMAIL_PATTERN.test(secondaryEmail)) {
      throw new BadRequestException(
        'Secondary Email must be a valid email address',
      );
    }

    if (
      input.leadSource !== undefined &&
      input.leadSource !== null &&
      !LEAD_SOURCES.includes(input.leadSource)
    ) {
      throw new BadRequestException('Invalid Lead Source');
    }

    if (
      input.leadStatus !== undefined &&
      !LEAD_STATUSES.includes(input.leadStatus)
    ) {
      throw new BadRequestException('Invalid Lead Status');
    }

    if (
      input.rating !== undefined &&
      input.rating !== null &&
      !LEAD_RATINGS.includes(input.rating)
    ) {
      throw new BadRequestException('Invalid Rating');
    }

    return {
      ownerId: this.normalizeOptionalString(input.ownerId),
      firstName: this.normalizeOptionalString(input.firstName),
      lastName: lastName ?? undefined,
      company: company ?? undefined,
      avatarUrl: normalizeOptionalAvatarUrl(input.avatarUrl, 'Avatar URL'),
      title: this.normalizeOptionalString(input.title),
      email,
      secondaryEmail,
      phone: this.normalizeOptionalString(input.phone),
      mobile: this.normalizeOptionalString(input.mobile),
      fax: this.normalizeOptionalString(input.fax),
      website: this.normalizeOptionalString(input.website),
      leadSource: input.leadSource,
      leadStatus: input.leadStatus,
      industry: this.normalizeOptionalString(input.industry),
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
      rating: input.rating,
      emailOptOut: input.emailOptOut,
      skypeId: this.normalizeOptionalString(input.skypeId),
      twitter: this.normalizeOptionalString(input.twitter),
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
