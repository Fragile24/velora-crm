import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TenantDbService, type TenantTransactionClient } from '../database/tenant-db.service.js';
import type { TenantPlan } from '../generated/prisma/client.js';
import { TenantContextService } from '../tenancy/tenant-context.service.js';
import {
  PLAN_FEATURE_LABELS,
  getMinimumPlanForFeature,
  getNextUpgradePlan,
  getPlanDefinition,
  getPlanLabel,
  hasPlanFeature,
  type PlanFeature,
} from './billing.constants.js';
import type {
  WorkspaceEntitlementsDto,
  WorkspaceUsageDto,
} from './dto/billing.dto.js';

function formatBytesLimit(bytes: number): string {
  const gb = 1024 * 1024 * 1024;
  if (bytes >= gb) {
    const value = bytes / gb;
    return `${Number.isInteger(value) ? value : value.toFixed(1)} GB`;
  }
  const mb = 1024 * 1024;
  return `${Math.round(bytes / mb)} MB`;
}

export type QuotaLockKey = 'records' | 'members' | 'storage' | 'dashboards';

@Injectable()
export class PlanEntitlementsService {
  private readonly quotaQueues = new Map<string, Promise<void>>();

  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly tenantContext: TenantContextService,
  ) {}

  /**
   * Serializes quota check + write pairs per (tenant, quotaKey) so bursts of
   * concurrent requests cannot race past plan limits (TOCTOU protection).
   */
  async runWithQuotaLock<T>(
    quotaKey: QuotaLockKey,
    work: (tx: TenantTransactionClient, tenantId: string) => Promise<T>,
    explicitTenantId?: string,
  ): Promise<T> {
    const tenantId = explicitTenantId ?? this.tenantContext.get()?.tenantId;
    if (!tenantId) {
      return work(undefined as unknown as TenantTransactionClient, '');
    }

    const lockKey = `${tenantId}:${quotaKey}`;
    const previous = this.quotaQueues.get(lockKey) ?? Promise.resolve();
    let releaseLock!: () => void;
    const current = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });
    const tail = previous.then(() => current);
    this.quotaQueues.set(lockKey, tail);

    await previous;
    try {
      return await this.tenantDb.withExplicitTenant(
        tenantId,
        async (tx) => {
          if (typeof tx.$executeRaw === 'function') {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`quota_lock:${quotaKey}:${tenantId}`}))`;
          }
          return work(tx, tenantId);
        },
        { maxWait: 10_000, timeout: 30_000 },
      );
    } finally {
      releaseLock();
      if (this.quotaQueues.get(lockKey) === tail) {
        this.quotaQueues.delete(lockKey);
      }
    }
  }

  async getUsage(tenantId: string): Promise<WorkspaceUsageDto> {
    return this.tenantDb.withExplicitTenant(tenantId, async (tx, activeId) => {
      const now = new Date();
      const [
        activeMembers,
        pendingInvitations,
        leadsCount,
        contactsCount,
        accountsCount,
        dealsCount,
        storageAggregate,
        customDashboards,
      ] = await Promise.all([
        tx.tenantMember.count({
          where: { tenantId: activeId, status: 'ACTIVE' },
        }),
        tx.organizationInvitation.count({
          where: {
            tenantId: activeId,
            status: 'PENDING',
            expiresAt: { gt: now },
          },
        }),
        tx.lead.count({ where: { tenantId: activeId } }),
        tx.contact.count({ where: { tenantId: activeId } }),
        tx.account.count({ where: { tenantId: activeId } }),
        tx.deal.count({ where: { tenantId: activeId } }),
        tx.document.aggregate({
          where: { tenantId: activeId },
          _sum: { sizeBytes: true },
        }),
        tx.analyticsDashboard.count({
          where: { tenantId: activeId, isSystem: false },
        }),
      ]);

      return {
        members: activeMembers + pendingInvitations,
        activeMembers,
        pendingInvitations,
        records: leadsCount + contactsCount + accountsCount + dealsCount,
        storageBytes: storageAggregate._sum.sizeBytes ?? 0,
        customDashboards,
      };
    });
  }

  async getEntitlements(
    tenantId: string,
    plan: TenantPlan,
  ): Promise<WorkspaceEntitlementsDto> {
    const definition = getPlanDefinition(plan);
    const usage = await this.getUsage(tenantId);
    return {
      plan: definition.id,
      planName: definition.name,
      limits: definition.limits,
      entitlements: definition.entitlements,
      usage,
    };
  }

  assertFeature(feature: PlanFeature, explicitPlan?: TenantPlan): void {
    const plan = explicitPlan ?? this.tenantContext.get()?.plan ?? 'FREE';
    if (hasPlanFeature(plan, feature)) return;

    const requiredPlan = getMinimumPlanForFeature(feature);
    const requiredPlanName = getPlanLabel(requiredPlan);
    const featureLabel = PLAN_FEATURE_LABELS[feature];

    throw new ForbiddenException({
      statusCode: 403,
      code: 'PLAN_UPGRADE_REQUIRED',
      feature,
      currentPlan: plan,
      requiredPlan,
      message: `${featureLabel} is available on the ${requiredPlanName} plan and above.`,
    });
  }

  async assertMemberCapacity(
    additional = 1,
    explicit?: { tenantId: string; plan: TenantPlan },
    tx?: TenantTransactionClient,
  ): Promise<void> {
    if (!Number.isFinite(additional) || additional <= 0) {
      throw new BadRequestException('Invalid member capacity increment');
    }
    const scope = this.resolveScope(explicit);

    const limit = getPlanDefinition(scope.plan).limits.maxMembers;
    if (limit === null) return;

    const readCount = async (
      client: TenantTransactionClient,
      activeId: string,
    ) => {
      const now = new Date();
      const [activeMembers, pendingInvitations] = await Promise.all([
        client.tenantMember.count({
          where: { tenantId: activeId, status: 'ACTIVE' },
        }),
        client.organizationInvitation.count({
          where: {
            tenantId: activeId,
            status: 'PENDING',
            expiresAt: { gt: now },
          },
        }),
      ]);
      return activeMembers + pendingInvitations;
    };
    const current = tx
      ? await readCount(tx, scope.tenantId)
      : await this.tenantDb.withExplicitTenant(scope.tenantId, readCount);

    if (current + additional > limit) {
      this.throwLimitReached({
        plan: scope.plan,
        limitKey: 'maxMembers',
        current,
        limit,
        message: `Your ${getPlanLabel(scope.plan)} plan includes up to ${limit} team members (including pending invitations). Upgrade your plan to add more people.`,
      });
    }
  }

  async assertRecordCapacity(
    additional = 1,
    explicit?: { tenantId: string; plan: TenantPlan },
    tx?: TenantTransactionClient,
  ): Promise<void> {
    if (!Number.isFinite(additional) || additional <= 0) {
      throw new BadRequestException('Invalid record capacity increment');
    }
    const scope = this.resolveScope(explicit);

    const limit = getPlanDefinition(scope.plan).limits.maxRecords;
    if (limit === null) return;

    const readCount = async (
      client: TenantTransactionClient,
      activeId: string,
    ) => {
      const [leads, contacts, accounts, deals] = await Promise.all([
        client.lead.count({ where: { tenantId: activeId } }),
        client.contact.count({ where: { tenantId: activeId } }),
        client.account.count({ where: { tenantId: activeId } }),
        client.deal.count({ where: { tenantId: activeId } }),
      ]);
      return leads + contacts + accounts + deals;
    };
    const current = tx
      ? await readCount(tx, scope.tenantId)
      : await this.tenantDb.withExplicitTenant(scope.tenantId, readCount);

    if (current + additional > limit) {
      this.throwLimitReached({
        plan: scope.plan,
        limitKey: 'maxRecords',
        current,
        limit,
        message: `Your ${getPlanLabel(scope.plan)} plan includes up to ${limit.toLocaleString('en-US')} CRM records. Upgrade your plan to add more.`,
      });
    }
  }

  async assertStorageCapacity(
    additionalBytes: number,
    explicit?: { tenantId: string; plan: TenantPlan },
    tx?: TenantTransactionClient,
  ): Promise<void> {
    if (!Number.isFinite(additionalBytes) || additionalBytes <= 0) {
      throw new BadRequestException('Invalid file size');
    }
    const scope = this.resolveScope(explicit);

    const limit = getPlanDefinition(scope.plan).limits.maxStorageBytes;
    if (limit === null) return;

    const readUsage = async (
      client: TenantTransactionClient,
      activeId: string,
    ) => {
      const agg = await client.document.aggregate({
        where: { tenantId: activeId },
        _sum: { sizeBytes: true },
      });
      return agg._sum.sizeBytes ?? 0;
    };
    const current = tx
      ? await readUsage(tx, scope.tenantId)
      : await this.tenantDb.withExplicitTenant(scope.tenantId, readUsage);

    if (current + additionalBytes > limit) {
      this.throwLimitReached({
        plan: scope.plan,
        limitKey: 'maxStorageBytes',
        current,
        limit,
        message: `Uploading this file exceeds your ${getPlanLabel(scope.plan)} plan's ${formatBytesLimit(limit)} document storage limit. Upgrade your plan for more storage.`,
      });
    }
  }

  async assertCustomDashboardCapacity(
    explicit?: { tenantId: string; plan: TenantPlan },
    tx?: TenantTransactionClient,
  ): Promise<void> {
    const scope = this.resolveScope(explicit);

    this.assertFeature('customDashboards', scope.plan);

    const limit = getPlanDefinition(scope.plan).limits.maxCustomDashboards;
    if (limit === null) return;

    const readCount = (
      client: TenantTransactionClient,
      activeId: string,
    ) =>
      client.analyticsDashboard.count({
        where: { tenantId: activeId, isSystem: false },
      });
    const current = tx
      ? await readCount(tx, scope.tenantId)
      : await this.tenantDb.withExplicitTenant(scope.tenantId, readCount);

    if (current + 1 > limit) {
      this.throwLimitReached({
        plan: scope.plan,
        limitKey: 'maxCustomDashboards',
        current,
        limit,
        message: `Your ${getPlanLabel(scope.plan)} plan includes up to ${limit} custom analytics dashboards. Upgrade to Scale for unlimited dashboards.`,
      });
    }
  }

  private resolveScope(
    explicit?: { tenantId: string; plan: TenantPlan },
  ): { tenantId: string; plan: TenantPlan } {
    if (explicit) return explicit;
    const active = this.tenantContext.get();
    if (!active) {
      throw new UnauthorizedException(
        'Tenant context is required for entitlement check',
      );
    }
    return { tenantId: active.tenantId, plan: active.plan };
  }

  private throwLimitReached(input: {
    plan: TenantPlan;
    limitKey: string;
    current: number;
    limit: number;
    message: string;
  }): never {
    const requiredPlan = getNextUpgradePlan(input.plan);
    throw new ForbiddenException({
      statusCode: 403,
      code: 'PLAN_LIMIT_REACHED',
      limitKey: input.limitKey,
      current: input.current,
      limit: input.limit,
      currentPlan: input.plan,
      requiredPlan,
      message: input.message,
    });
  }
}
