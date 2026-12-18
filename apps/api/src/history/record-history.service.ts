import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import {
  HistoryEntityType,
  type Prisma,
} from '../generated/prisma/client.js';
import {
  PLAN_FEATURE_LABELS,
  getMinimumPlanForFeature,
  getPlanLabel,
  hasPlanFeature,
} from '../billing/billing.constants.js';
import {
  PERMISSIONS,
  type Permission,
} from '../rbac/permissions.constants.js';
import { TenantContextService } from '../tenancy/tenant-context.service.js';
import {
  HISTORY_DEFAULT_LIMIT,
  HISTORY_MAX_LIMIT,
  HISTORY_WRITE_BATCH_SIZE,
} from './history.constants.js';
import type {
  HistoryListResponseDto,
} from './dto/history-response.dto.js';
import type {
  HistoryChange,
  HistoryField,
} from './history.types.js';
import { buildHistoryChanges } from './record-diff.js';

interface HistoryUpdate<T> {
  entityId: string;
  before: T;
  after: T;
}

const ENTITY_READ_PERMISSIONS: Record<HistoryEntityType, Permission> = {
  LEAD: PERMISSIONS.LEADS_READ,
  ACCOUNT: PERMISSIONS.ACCOUNTS_READ,
  CONTACT: PERMISSIONS.CONTACTS_READ,
  DEAL: PERMISSIONS.DEALS_READ,
  CAMPAIGN: PERMISSIONS.CAMPAIGNS_READ,
  ACTIVITY: PERMISSIONS.ACTIVITIES_READ,
};

@Injectable()
export class RecordHistoryService {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly tenantContext: TenantContextService,
  ) {}

  recordCreate(
    tx: TenantTransactionClient,
    tenantId: string,
    entityType: HistoryEntityType,
    entityId: string,
  ) {
    return tx.recordHistory.create({
      data: {
        tenantId,
        entityType,
        entityId,
        action: 'CREATED',
        changes: [],
        ...this.actorSnapshot(),
      },
    });
  }

  async recordUpdates<T>(
    tx: TenantTransactionClient,
    tenantId: string,
    entityType: HistoryEntityType,
    updates: HistoryUpdate<T>[],
    fields: readonly HistoryField<T>[],
    options?: { isBulk?: boolean },
  ): Promise<void> {
    const actor = this.actorSnapshot();
    const rows: Prisma.RecordHistoryCreateManyInput[] = [];

    for (const update of updates) {
      const changes = buildHistoryChanges(
        update.before,
        update.after,
        fields,
      );
      if (changes.length === 0) continue;

      rows.push({
        tenantId,
        entityType,
        entityId: update.entityId,
        action: 'UPDATED',
        changes: changes as unknown as Prisma.InputJsonValue,
        isBulk: options?.isBulk ?? false,
        ...actor,
      });
    }

    await this.createManyBatched(tx, rows);
  }

  async recordDeletes(
    tx: TenantTransactionClient,
    tenantId: string,
    entityType: HistoryEntityType,
    entityIds: string[],
    options?: { isBulk?: boolean },
  ): Promise<void> {
    if (entityIds.length === 0) return;
    const actor = this.actorSnapshot();

    await this.createManyBatched(
      tx,
      entityIds.map((entityId) => ({
        tenantId,
        entityType,
        entityId,
        action: 'DELETED',
        changes: [] as unknown as Prisma.InputJsonValue,
        isBulk: options?.isBulk ?? false,
        ...actor,
      })),
    );
  }

  findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<HistoryListResponseDto> {
    const entityType = this.parseEntityType(rawQuery.entityType);
    this.assertEntityAccess(entityType);
    const entityId = this.parseSingle(rawQuery.entityId);
    if (!entityId) {
      throw new BadRequestException('entityId is required');
    }

    const rawLimit = this.parseSingle(rawQuery.limit);
    const parsedLimit = rawLimit ? Number.parseInt(rawLimit, 10) : NaN;
    const limit = Number.isFinite(parsedLimit)
      ? Math.min(Math.max(parsedLimit, 1), HISTORY_MAX_LIMIT)
      : HISTORY_DEFAULT_LIMIT;

    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = { tenantId, entityType, entityId };
      const [items, total] = await Promise.all([
        tx.recordHistory.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: limit,
        }),
        tx.recordHistory.count({ where }),
      ]);

      return {
        total,
        items: items.map((entry) => ({
          id: entry.id,
          entityType: entry.entityType,
          entityId: entry.entityId,
          action: entry.action,
          actor:
            entry.actorName || entry.actorEmail
              ? {
                  id: entry.actorId,
                  name: entry.actorName,
                  email: entry.actorEmail,
                }
              : null,
          changes: this.parseChanges(entry.changes),
          isBulk: entry.isBulk,
          createdAt: entry.createdAt,
        })),
      };
    });
  }

  private async createManyBatched(
    tx: TenantTransactionClient,
    rows: Prisma.RecordHistoryCreateManyInput[],
  ): Promise<void> {
    for (let index = 0; index < rows.length; index += HISTORY_WRITE_BATCH_SIZE) {
      await tx.recordHistory.createMany({
        data: rows.slice(index, index + HISTORY_WRITE_BATCH_SIZE),
      });
    }
  }

  private assertEntityAccess(entityType: HistoryEntityType): void {
    const actor = this.tenantContext.getActor();
    if (!actor) {
      throw new ForbiddenException('Active organization member is required');
    }
    if (!actor.permissions.includes(ENTITY_READ_PERMISSIONS[entityType])) {
      throw new ForbiddenException(
        `Missing required permission: ${ENTITY_READ_PERMISSIONS[entityType]}`,
      );
    }
    if (entityType === 'CAMPAIGN') {
      const plan = this.tenantContext.get()?.plan ?? 'FREE';
      if (!hasPlanFeature(plan, 'campaigns')) {
        const requiredPlan = getMinimumPlanForFeature('campaigns');
        const requiredPlanName = getPlanLabel(requiredPlan);
        const featureLabel = PLAN_FEATURE_LABELS.campaigns;
        throw new ForbiddenException({
          statusCode: 403,
          code: 'PLAN_UPGRADE_REQUIRED',
          feature: 'campaigns',
          currentPlan: plan,
          requiredPlan,
          message: `${featureLabel} is available on the ${requiredPlanName} plan and above.`,
        });
      }
    }
  }

  private actorSnapshot(): {
    actorId: string | null;
    actorName: string | null;
    actorEmail: string | null;
  } {
    const actor = this.tenantContext.getActor();
    return {
      actorId: actor?.userId ?? null,
      actorName: actor?.name ?? null,
      actorEmail: actor?.email ?? null,
    };
  }

  private parseChanges(value: Prisma.JsonValue): HistoryChange[] {
    if (!Array.isArray(value)) return [];

    return value.flatMap((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
      const record = item as Record<string, unknown>;
      if (
        typeof record.field !== 'string' ||
        typeof record.label !== 'string'
      ) {
        return [];
      }
      return [
        {
          field: record.field,
          label: record.label,
          kind:
            record.kind === 'date' || record.kind === 'datetime'
              ? record.kind
              : 'text',
          from: typeof record.from === 'string' ? record.from : null,
          to: typeof record.to === 'string' ? record.to : null,
        },
      ];
    });
  }

  private parseEntityType(
    value: string | string[] | undefined,
  ): HistoryEntityType {
    const entityType = this.parseSingle(value)?.toUpperCase();
    const allowed = Object.values(HistoryEntityType) as string[];
    if (!entityType || !allowed.includes(entityType)) {
      throw new BadRequestException('Invalid entityType');
    }
    return entityType as HistoryEntityType;
  }

  private parseSingle(
    value: string | string[] | undefined,
  ): string | undefined {
    const raw = Array.isArray(value) ? value[0] : value;
    const trimmed = raw?.trim();
    return trimmed || undefined;
  }
}
