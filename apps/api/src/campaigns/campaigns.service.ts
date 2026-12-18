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
  CampaignStatus,
  CampaignType,
  Prisma,
} from '../generated/prisma/client.js';
import { CampaignsRepository } from './campaigns.repository.js';
import {
  CAMPAIGN_MASS_UPDATABLE_FIELDS,
  CAMPAIGN_SORT_FIELDS,
  CAMPAIGN_STATUSES,
  CAMPAIGN_TYPES,
  type CampaignSortField,
} from './campaigns.constants.js';
import { serializeCampaignsExport } from './campaigns.export.js';
import type {
  BulkCampaignTargetDto,
  ExportCampaignsDto,
  MassDeleteCampaignsDto,
  MassUpdateCampaignsDto,
  ResolvedBulkTarget,
} from './dto/campaign-bulk.dto.js';
import {
  parseCampaignFilterParams,
  parseCampaignListQuery,
} from './dto/campaign-query.dto.js';
import {
  type CampaignResponseDto,
  toCampaignResponse,
} from './dto/campaign-response.dto.js';
import type {
  CreateCampaignDto,
  UpdateCampaignDto,
} from './dto/create-campaign.dto.js';

@Injectable()
export class CampaignsService {
  constructor(private readonly campaignsRepository: CampaignsRepository) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<PaginatedResponse<CampaignResponseDto>> {
    const query = parseCampaignListQuery(rawQuery);
    const { items, total } =
      await this.campaignsRepository.findManyPaginated(query);
    return buildPaginatedResponse(
      items.map(toCampaignResponse),
      total,
      query.page,
      query.pageSize,
    );
  }

  async findOne(id: string): Promise<CampaignResponseDto> {
    const campaign = await this.campaignsRepository.findById(id);
    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }
    return toCampaignResponse(campaign);
  }

  async create(input: CreateCampaignDto): Promise<CampaignResponseDto> {
    const normalized = this.normalizePayload(input, true);
    const campaign = await this.campaignsRepository.create(
      normalized as CreateCampaignDto,
    );
    return toCampaignResponse(campaign);
  }

  async update(
    id: string,
    input: UpdateCampaignDto,
  ): Promise<CampaignResponseDto> {
    const normalized = this.normalizePayload(input, false);
    const campaign = await this.campaignsRepository.update(id, normalized);
    return toCampaignResponse(campaign);
  }

  remove(id: string) {
    return this.campaignsRepository.remove(id);
  }

  async massUpdate(
    dto: MassUpdateCampaignsDto,
  ): Promise<{ updatedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);

    if (!CAMPAIGN_MASS_UPDATABLE_FIELDS.includes(dto.field)) {
      throw new BadRequestException(
        `Field "${String(dto.field)}" is not allowed for mass update`,
      );
    }

    const patch: Prisma.CampaignUncheckedUpdateManyInput = {};
    let ownerIdToVerify: string | null | undefined;

    switch (dto.field) {
      case 'status': {
        if (
          typeof dto.value !== 'string' ||
          !CAMPAIGN_STATUSES.includes(dto.value as CampaignStatus)
        ) {
          throw new BadRequestException('Invalid campaign status value');
        }
        patch.status = dto.value as CampaignStatus;
        break;
      }
      case 'type': {
        if (
          typeof dto.value !== 'string' ||
          !CAMPAIGN_TYPES.includes(dto.value as CampaignType)
        ) {
          throw new BadRequestException('Invalid campaign type value');
        }
        patch.type = dto.value as CampaignType;
        break;
      }
      case 'ownerId': {
        const ownerId = this.normalizeOptionalString(dto.value);
        patch.ownerId = ownerId ?? null;
        ownerIdToVerify = ownerId;
        break;
      }
      case 'startDate':
      case 'endDate': {
        patch[dto.field] = this.parseOptionalDate(dto.value) ?? null;
        break;
      }
    }

    return this.campaignsRepository.massUpdate(
      target,
      patch,
      ownerIdToVerify,
    );
  }

  massDelete(
    dto: MassDeleteCampaignsDto,
  ): Promise<{ deletedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);
    return this.campaignsRepository.massDelete(target);
  }

  async exportCampaigns(dto: ExportCampaignsDto) {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const format = dto.format === 'json' ? 'json' : 'csv';
    const target: ResolvedBulkTarget = dto.selectAllMatching
      ? { filters: parseCampaignFilterParams(dto.filters, true) }
      : dto.ids !== undefined
        ? { ids: this.dedupeIds(dto.ids) }
        : { filters: parseCampaignFilterParams(dto.filters, true) };

    const sortBy: CampaignSortField = CAMPAIGN_SORT_FIELDS.includes(
      dto.sortBy as CampaignSortField,
    )
      ? (dto.sortBy as CampaignSortField)
      : 'createdAt';
    const sortOrder = parseSortOrder(dto.sortOrder);

    const campaigns = await this.campaignsRepository.findForExport(
      target,
      sortBy,
      sortOrder,
    );
    return serializeCampaignsExport(
      campaigns.map(toCampaignResponse),
      format,
      dto.columns,
    );
  }

  private resolveBulkTarget(dto: BulkCampaignTargetDto): ResolvedBulkTarget {
    if (dto.selectAllMatching) {
      return { filters: parseCampaignFilterParams(dto.filters, true) };
    }
    const ids = this.dedupeIds(dto.ids ?? []);
    if (ids.length === 0) {
      throw new BadRequestException(
        'Select at least one campaign or enable selectAllMatching',
      );
    }
    return { ids };
  }

  private dedupeIds(ids: unknown): string[] {
    if (!Array.isArray(ids)) {
      throw new BadRequestException('ids must be an array');
    }
    return [
      ...new Set(
        ids
          .map((id) => {
            if (typeof id !== 'string') {
              throw new BadRequestException('ids must be strings');
            }
            return id.trim();
          })
          .filter(Boolean),
      ),
    ];
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
  }

  private normalizeOptionalString(value: unknown): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value !== 'string') {
      throw new BadRequestException('Value must be a string');
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }

  private normalizeOptionalNumber(
    value: unknown,
    fieldName: string,
  ): number | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    let parsed: number;
    if (typeof value === 'number') {
      parsed = value;
    } else if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) {
        throw new BadRequestException(
          `${fieldName} must be a non-negative number`,
        );
      }
      parsed = Number(trimmed);
    } else {
      throw new BadRequestException(`${fieldName} must be a non-negative number`);
    }
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new BadRequestException(
        `${fieldName} must be a non-negative number`,
      );
    }
    if (parsed > 9_999_999_999_999.99) {
      throw new BadRequestException(`${fieldName} is out of range`);
    }
    return parsed;
  }

  private parseOptionalDate(value: unknown): Date | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    if (typeof value !== 'string') {
      throw new BadRequestException('Date must be a valid date');
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Date must be a valid date');
    }
    return date;
  }

  private normalizePayload(
    input: UpdateCampaignDto,
    requireCoreFields: boolean,
  ): UpdateCampaignDto {
    if (!this.isPlainObject(input)) {
      throw new BadRequestException('Request body must be an object');
    }
    const name = this.normalizeOptionalString(input.name);
    if (requireCoreFields) {
      if (!name) throw new BadRequestException('Campaign Name is required');
    } else if (input.name !== undefined && !name) {
      throw new BadRequestException('Campaign Name cannot be empty');
    }

    if (input.type !== undefined && !CAMPAIGN_TYPES.includes(input.type)) {
      throw new BadRequestException('Invalid Campaign Type');
    }
    if (
      input.status !== undefined &&
      !CAMPAIGN_STATUSES.includes(input.status)
    ) {
      throw new BadRequestException('Invalid Campaign Status');
    }

    const startDate = this.parseOptionalDate(input.startDate);
    const endDate = this.parseOptionalDate(input.endDate);
    if (startDate && endDate && endDate < startDate) {
      throw new BadRequestException('End Date must be after Start Date');
    }

    return {
      ownerId: this.normalizeOptionalString(input.ownerId),
      name: name ?? undefined,
      type: input.type,
      status: input.status,
      startDate:
        input.startDate === '' ? null : input.startDate,
      endDate: input.endDate === '' ? null : input.endDate,
      budget: this.normalizeOptionalNumber(input.budget, 'Budget'),
      expectedRevenue: this.normalizeOptionalNumber(
        input.expectedRevenue,
        'Expected Revenue',
      ),
      description: this.normalizeOptionalString(input.description),
    };
  }
}
