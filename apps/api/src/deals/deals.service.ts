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
import type { DealStage, Prisma } from '../generated/prisma/client.js';
import { DealsRepository } from './deals.repository.js';
import {
  DEAL_CURRENCIES,
  DEAL_MASS_UPDATABLE_FIELDS,
  DEAL_SORT_FIELDS,
  DEAL_STAGES,
  type DealCurrency,
  type DealSortField,
} from './deals.constants.js';
import { serializeDealsExport } from './deals.export.js';
import type {
  BulkDealTargetDto,
  ExportDealsDto,
  MassDeleteDealsDto,
  MassUpdateDealsDto,
  ResolvedBulkTarget,
} from './dto/deal-bulk.dto.js';
import {
  parseDealFilterParams,
  parseDealListQuery,
} from './dto/deal-query.dto.js';
import {
  type DealResponseDto,
  toDealResponse,
} from './dto/deal-response.dto.js';
import type {
  CreateDealDto,
  UpdateDealDto,
} from './dto/create-deal.dto.js';

@Injectable()
export class DealsService {
  constructor(
    private readonly dealsRepository: DealsRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
  ) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<PaginatedResponse<DealResponseDto>> {
    const query = parseDealListQuery(rawQuery);
    const { items, total } = await this.dealsRepository.findManyPaginated(query);
    return buildPaginatedResponse(
      items.map(toDealResponse),
      total,
      query.page,
      query.pageSize,
    );
  }

  async findOne(id: string): Promise<DealResponseDto> {
    const deal = await this.dealsRepository.findById(id);
    if (!deal) {
      throw new NotFoundException('Deal not found');
    }
    return toDealResponse(deal);
  }

  async create(input: CreateDealDto): Promise<DealResponseDto> {
    const normalized = this.normalizeDealPayload(input, true);
    const run = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      if (tx) {
        await this.entitlements?.assertRecordCapacity(1, undefined, tx);
      } else {
        await this.entitlements?.assertRecordCapacity(1);
      }
      return tx
        ? this.dealsRepository.create(
            normalized as CreateDealDto,
            tx,
            tenantId,
          )
        : this.dealsRepository.create(normalized as CreateDealDto);
    };
    const deal =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('records', run)
        : await run();
    return toDealResponse(deal);
  }

  async update(id: string, input: UpdateDealDto): Promise<DealResponseDto> {
    const normalized = this.normalizeDealPayload(input, false);
    const deal = await this.dealsRepository.update(id, normalized);
    return toDealResponse(deal);
  }

  remove(id: string) {
    return this.dealsRepository.remove(id);
  }

  async massUpdate(dto: MassUpdateDealsDto): Promise<{ updatedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);

    if (!DEAL_MASS_UPDATABLE_FIELDS.includes(dto.field)) {
      throw new BadRequestException(
        `Field "${String(dto.field)}" is not allowed for mass update`,
      );
    }

    const patch: Prisma.DealUncheckedUpdateManyInput = {};
    let ownerIdToVerify: string | null | undefined;

    switch (dto.field) {
      case 'stage': {
        if (
          typeof dto.value !== 'string' ||
          !DEAL_STAGES.includes(dto.value as DealStage)
        ) {
          throw new BadRequestException('Invalid deal stage value');
        }
        patch.stage = dto.value as DealStage;
        break;
      }
      case 'currency': {
        const currency = this.normalizeCurrency(dto.value);
        if (!currency) {
          throw new BadRequestException('Currency is required');
        }
        patch.currency = currency;
        break;
      }
      case 'expectedCloseAt': {
        patch.expectedCloseAt = this.parseOptionalDate(dto.value) ?? null;
        break;
      }
      case 'ownerId': {
        const ownerId = this.normalizeOptionalString(dto.value);
        patch.ownerId = ownerId ?? null;
        ownerIdToVerify = ownerId;
        break;
      }
    }

    return this.dealsRepository.massUpdate(target, patch, ownerIdToVerify);
  }

  massDelete(dto: MassDeleteDealsDto): Promise<{ deletedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);
    return this.dealsRepository.massDelete(target);
  }

  async exportDeals(dto: ExportDealsDto) {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const format = dto.format === 'json' ? 'json' : 'csv';
    const target: ResolvedBulkTarget = dto.selectAllMatching
      ? { filters: parseDealFilterParams(dto.filters, true) }
      : dto.ids !== undefined
        ? { ids: this.dedupeIds(dto.ids) }
        : { filters: parseDealFilterParams(dto.filters, true) };

    const sortBy: DealSortField = DEAL_SORT_FIELDS.includes(
      dto.sortBy as DealSortField,
    )
      ? (dto.sortBy as DealSortField)
      : 'createdAt';
    const sortOrder = parseSortOrder(dto.sortOrder);

    const deals = await this.dealsRepository.findForExport(
      target,
      sortBy,
      sortOrder,
    );
    return serializeDealsExport(
      deals.map(toDealResponse),
      format,
      dto.columns,
    );
  }

  private resolveBulkTarget(dto: BulkDealTargetDto): ResolvedBulkTarget {
    if (dto.selectAllMatching) {
      return { filters: parseDealFilterParams(dto.filters, true) };
    }
    const ids = this.dedupeIds(dto.ids ?? []);
    if (ids.length === 0) {
      throw new BadRequestException(
        'Select at least one deal or enable selectAllMatching',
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

  private normalizeCurrency(value: unknown): string | undefined {
    if (value === undefined) return undefined;
    if (value === null) return undefined;
    if (typeof value !== 'string') {
      throw new BadRequestException('Currency must be a 3-letter code');
    }
    const currency = value.trim().toUpperCase();
    if (!currency) return undefined;
    if (!DEAL_CURRENCIES.includes(currency as DealCurrency)) {
      throw new BadRequestException('Invalid currency');
    }
    return currency;
  }

  private normalizeValueCents(value: unknown): number | undefined {
    if (value === undefined) return undefined;
    if (value === null) return 0;
    let parsed: number;
    if (typeof value === 'number') {
      parsed = value;
    } else if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) {
        throw new BadRequestException(
          'Deal value must be a non-negative number',
        );
      }
      parsed = Number(trimmed);
    } else {
      throw new BadRequestException('Deal value must be a non-negative number');
    }
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new BadRequestException(
        'Deal value must be a non-negative number',
      );
    }
    const rounded = Math.round(parsed);
    if (!Number.isSafeInteger(rounded)) {
      throw new BadRequestException('Deal value is out of range');
    }
    return rounded;
  }

  private parseOptionalDate(value: unknown): Date | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    if (typeof value !== 'string') {
      throw new BadRequestException('Expected Close Date must be a valid date');
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Expected Close Date must be a valid date');
    }
    return date;
  }

  private normalizeDealPayload(
    input: UpdateDealDto,
    requireCoreFields: boolean,
  ): UpdateDealDto {
    if (!this.isPlainObject(input)) {
      throw new BadRequestException('Request body must be an object');
    }
    const title = this.normalizeOptionalString(input.title);

    if (requireCoreFields) {
      if (!title) throw new BadRequestException('Deal Title is required');
    } else if (input.title !== undefined && !title) {
      throw new BadRequestException('Deal Title cannot be empty');
    }

    if (input.stage !== undefined && !DEAL_STAGES.includes(input.stage)) {
      throw new BadRequestException('Invalid Deal Stage');
    }

    this.parseOptionalDate(input.expectedCloseAt);

    return {
      ownerId: this.normalizeOptionalString(input.ownerId),
      accountId: this.normalizeOptionalString(input.accountId),
      contactId: this.normalizeOptionalString(input.contactId),
      title: title ?? undefined,
      valueCents: this.normalizeValueCents(input.valueCents),
      currency: this.normalizeCurrency(input.currency),
      stage: input.stage,
      expectedCloseAt:
        input.expectedCloseAt === '' ? null : input.expectedCloseAt,
      description: this.normalizeOptionalString(input.description),
    };
  }
}
