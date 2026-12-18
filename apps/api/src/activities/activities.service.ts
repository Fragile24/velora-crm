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
  ActivityPriority,
  ActivityStatus,
  CallDirection,
  Prisma,
} from '../generated/prisma/client.js';
import { ActivitiesRepository } from './activities.repository.js';
import {
  ACTIVITY_MASS_UPDATABLE_FIELDS,
  ACTIVITY_MODULE_CONFIG,
  ACTIVITY_PRIORITIES,
  ACTIVITY_SORT_FIELDS,
  ACTIVITY_STATUSES,
  CALL_DIRECTIONS,
  type ActivityModuleType,
  type ActivitySortField,
} from './activities.constants.js';
import { serializeActivitiesExport } from './activities.export.js';
import type {
  BulkActivityTargetDto,
  ExportActivitiesDto,
  MassDeleteActivitiesDto,
  MassUpdateActivitiesDto,
  ResolvedBulkTarget,
} from './dto/activity-bulk.dto.js';
import {
  parseActivityFilterParams,
  parseActivityListQuery,
} from './dto/activity-query.dto.js';
import {
  type ActivityResponseDto,
  toActivityResponse,
} from './dto/activity-response.dto.js';
import type {
  CreateActivityDto,
  UpdateActivityDto,
} from './dto/create-activity.dto.js';

@Injectable()
export class ActivitiesService {
  constructor(private readonly activitiesRepository: ActivitiesRepository) {}

  async findAll(
    moduleType: ActivityModuleType,
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<PaginatedResponse<ActivityResponseDto>> {
    const query = parseActivityListQuery(rawQuery);
    const { items, total } =
      await this.activitiesRepository.findManyPaginated(moduleType, query);
    const response = buildPaginatedResponse(
      items.map(toActivityResponse),
      total,
      query.page,
      query.pageSize,
    );
    return response;
  }

  async findOne(
    moduleType: ActivityModuleType,
    id: string,
  ): Promise<ActivityResponseDto> {
    const activity = await this.activitiesRepository.findById(moduleType, id);
    if (!activity) {
      throw new NotFoundException(
        `${ACTIVITY_MODULE_CONFIG[moduleType].singular} not found`,
      );
    }
    return toActivityResponse(activity);
  }

  async create(
    moduleType: ActivityModuleType,
    input: CreateActivityDto,
  ): Promise<ActivityResponseDto> {
    const normalized = this.normalizePayload(input, true);
    const activity = await this.activitiesRepository.create(
      moduleType,
      normalized as CreateActivityDto,
    );
    return toActivityResponse(activity);
  }

  async update(
    moduleType: ActivityModuleType,
    id: string,
    input: UpdateActivityDto,
  ): Promise<ActivityResponseDto> {
    const normalized = this.normalizePayload(input, false);
    const activity = await this.activitiesRepository.update(
      moduleType,
      id,
      normalized,
    );
    return toActivityResponse(activity);
  }

  remove(moduleType: ActivityModuleType, id: string) {
    return this.activitiesRepository.remove(moduleType, id);
  }

  async massUpdate(
    moduleType: ActivityModuleType,
    dto: MassUpdateActivitiesDto,
  ): Promise<{ updatedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);

    if (!ACTIVITY_MASS_UPDATABLE_FIELDS.includes(dto.field)) {
      throw new BadRequestException(
        `Field "${String(dto.field)}" is not allowed for mass update`,
      );
    }

    const patch: Prisma.ActivityUncheckedUpdateManyInput = {};
    let ownerIdToVerify: string | null | undefined;

    switch (dto.field) {
      case 'status': {
        if (
          typeof dto.value !== 'string' ||
          !ACTIVITY_STATUSES.includes(dto.value as ActivityStatus)
        ) {
          throw new BadRequestException('Invalid status value');
        }
        patch.status = dto.value as ActivityStatus;
        patch.completedAt =
          dto.value === 'COMPLETED' ? new Date() : null;
        break;
      }
      case 'priority': {
        if (
          typeof dto.value !== 'string' ||
          !ACTIVITY_PRIORITIES.includes(dto.value as ActivityPriority)
        ) {
          throw new BadRequestException('Invalid priority value');
        }
        patch.priority = dto.value as ActivityPriority;
        break;
      }
      case 'ownerId': {
        const ownerId = this.normalizeOptionalString(dto.value);
        patch.ownerId = ownerId ?? null;
        ownerIdToVerify = ownerId;
        break;
      }
      case 'dueAt': {
        patch.dueAt = this.parseOptionalDate(dto.value) ?? null;
        break;
      }
      case 'startAt': {
        patch.startAt = this.parseOptionalDate(dto.value) ?? null;
        break;
      }
      case 'location':
      case 'callResult': {
        patch[dto.field] = this.normalizeOptionalString(dto.value) ?? null;
        break;
      }
    }

    return this.activitiesRepository.massUpdate(
      moduleType,
      target,
      patch,
      ownerIdToVerify,
    );
  }

  massDelete(
    moduleType: ActivityModuleType,
    dto: MassDeleteActivitiesDto,
  ): Promise<{ deletedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);
    return this.activitiesRepository.massDelete(moduleType, target);
  }

  async exportActivities(
    moduleType: ActivityModuleType,
    dto: ExportActivitiesDto,
  ) {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const format = dto.format === 'json' ? 'json' : 'csv';
    const target: ResolvedBulkTarget = dto.selectAllMatching
      ? { filters: parseActivityFilterParams(dto.filters, true) }
      : dto.ids !== undefined
        ? { ids: this.dedupeIds(dto.ids) }
        : { filters: parseActivityFilterParams(dto.filters, true) };

    const sortBy: ActivitySortField = ACTIVITY_SORT_FIELDS.includes(
      dto.sortBy as ActivitySortField,
    )
      ? (dto.sortBy as ActivitySortField)
      : 'createdAt';
    const sortOrder = parseSortOrder(dto.sortOrder);

    const activities = await this.activitiesRepository.findForExport(
      moduleType,
      target,
      sortBy,
      sortOrder,
    );
    return serializeActivitiesExport(
      moduleType,
      activities.map(toActivityResponse),
      format,
      dto.columns,
    );
  }

  private resolveBulkTarget(dto: BulkActivityTargetDto): ResolvedBulkTarget {
    if (dto.selectAllMatching) {
      return { filters: parseActivityFilterParams(dto.filters, true) };
    }
    const ids = this.dedupeIds(dto.ids ?? []);
    if (ids.length === 0) {
      throw new BadRequestException(
        'Select at least one record or enable selectAllMatching',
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
    const rounded = Math.round(parsed);
    if (rounded > 2_147_483_647) {
      throw new BadRequestException(`${fieldName} is out of range`);
    }
    return rounded;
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
    input: UpdateActivityDto,
    requireCoreFields: boolean,
  ): UpdateActivityDto {
    if (!this.isPlainObject(input)) {
      throw new BadRequestException('Request body must be an object');
    }
    const subject = this.normalizeOptionalString(input.subject);

    if (requireCoreFields) {
      if (!subject) throw new BadRequestException('Subject is required');
    } else if (input.subject !== undefined && !subject) {
      throw new BadRequestException('Subject cannot be empty');
    }

    if (
      input.status !== undefined &&
      !ACTIVITY_STATUSES.includes(input.status)
    ) {
      throw new BadRequestException('Invalid Status');
    }
    if (
      input.priority !== undefined &&
      !ACTIVITY_PRIORITIES.includes(input.priority)
    ) {
      throw new BadRequestException('Invalid Priority');
    }
    if (
      input.callDirection !== undefined &&
      input.callDirection !== null &&
      !CALL_DIRECTIONS.includes(input.callDirection as CallDirection)
    ) {
      throw new BadRequestException('Invalid Call Direction');
    }

    this.parseOptionalDate(input.dueAt);
    const startAt = this.parseOptionalDate(input.startAt);
    const endAt = this.parseOptionalDate(input.endAt);
    if (startAt && endAt && endAt <= startAt) {
      throw new BadRequestException('End must be after Start');
    }

    let completedAt = this.parseOptionalDate(input.completedAt);
    if (
      input.completedAt === undefined &&
      input.status !== undefined &&
      input.status !== 'COMPLETED'
    ) {
      completedAt = null;
    }

    return {
      accountId: this.normalizeOptionalString(input.accountId),
      contactId: this.normalizeOptionalString(input.contactId),
      dealId: this.normalizeOptionalString(input.dealId),
      ownerId: this.normalizeOptionalString(input.ownerId),
      subject: subject ?? undefined,
      body: this.normalizeOptionalString(input.body),
      priority: input.priority,
      status: input.status,
      location: this.normalizeOptionalString(input.location),
      dueAt: input.dueAt === '' ? null : input.dueAt,
      startAt: input.startAt === '' ? null : input.startAt,
      endAt: input.endAt === '' ? null : input.endAt,
      durationMinutes: this.normalizeOptionalNumber(
        input.durationMinutes,
        'Duration',
      ),
      callDirection: input.callDirection,
      callResult: this.normalizeOptionalString(input.callResult),
      completedAt:
        completedAt === null
          ? null
          : completedAt === undefined
            ? undefined
            : completedAt.toISOString(),
    };
  }
}
