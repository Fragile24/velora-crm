import { BadRequestException } from '@nestjs/common';
import {
  getStripeConfig,
  isStripePastDueExpired,
} from '../billing/billing.config.js';
import { cancelStripeSubscription } from '../billing/providers/stripe.provider.js';
import type { TenantTransactionClient } from '../database/tenant-db.service.js';
import type { MemberRole, TenantPlan } from '../generated/prisma/client.js';
import { SYSTEM_ROLE_DEFINITIONS } from '../rbac/permissions.constants.js';
import type {
  RepairActionKey,
  TenantDiagnosticIssueDto,
} from './platform-admin.types.js';

const STALE_PAYMENT_MS = 7 * 24 * 60 * 60 * 1000;

export const ALL_REPAIR_ACTIONS: readonly RepairActionKey[] = [
  'repair_system_roles',
  'sync_plan_subscription',
  'expire_stale_invitations',
  'expire_stale_payments',
  'clear_orphaned_owners',
  'complete_member_onboarding',
];

export async function inspectTenantDiagnostics(
  tx: TenantTransactionClient,
  tenantId: string,
  tenantPlan: TenantPlan,
): Promise<TenantDiagnosticIssueDto[]> {
  const now = new Date();
  const stalePaymentCutoff = new Date(now.getTime() - STALE_PAYMENT_MS);

  const [
    roles,
    members,
    subscription,
    expiredInvitesCount,
    stalePaymentsCount,
  ] = await Promise.all([
    tx.organizationRole.findMany({
      where: { tenantId },
      select: { id: true, slug: true, isSystem: true, baseRole: true },
    }),
    tx.tenantMember.findMany({
      where: { tenantId },
      select: {
        id: true,
        userId: true,
        role: true,
        status: true,
        organizationRoleId: true,
        user: { select: { onboardingCompletedAt: true } },
      },
    }),
    tx.billingSubscription.findUnique({
      where: { tenantId },
      select: {
        plan: true,
        status: true,
        provider: true,
        currentPeriodStart: true,
        currentPeriodEnd: true,
        stripeSubscriptionId: true,
      },
    }),
    tx.organizationInvitation.count({
      where: { tenantId, status: 'PENDING', expiresAt: { lte: now } },
    }),
    tx.billingPayment.count({
      where: {
        tenantId,
        provider: 'BANK',
        status: { in: ['PENDING', 'AWAITING_REVIEW'] },
        createdAt: { lte: stalePaymentCutoff },
      },
    }),
  ]);

  const memberUserIds = members.map((m) => m.userId);
  const orphanWhere =
    memberUserIds.length > 0
      ? { tenantId, ownerId: { not: null, notIn: memberUserIds } }
      : { tenantId, ownerId: { not: null } };

  const [
    orphanLeads,
    orphanContacts,
    orphanAccounts,
    orphanDeals,
    orphanActivities,
    orphanCampaigns,
  ] = await Promise.all([
    tx.lead.count({ where: orphanWhere }),
    tx.contact.count({ where: orphanWhere }),
    tx.account.count({ where: orphanWhere }),
    tx.deal.count({ where: orphanWhere }),
    tx.activity.count({ where: orphanWhere }),
    tx.campaign.count({ where: orphanWhere }),
  ]);

  const issues: TenantDiagnosticIssueDto[] = [];

  const roleSlugs = new Set(roles.map((r) => r.slug));
  const missingSystemSlugs = SYSTEM_ROLE_DEFINITIONS.filter(
    (def) => !roleSlugs.has(def.slug),
  ).map((def) => def.slug);
  if (missingSystemSlugs.length > 0) {
    issues.push({
      code: 'missing_system_roles',
      severity: 'error',
      count: missingSystemSlugs.length,
      repairAction: 'repair_system_roles',
      details: `Missing system roles: ${missingSystemSlugs.join(', ')}`,
    });
  }

  const activeOwners = members.filter(
    (m) => m.role === 'OWNER' && m.status === 'ACTIVE',
  );
  if (activeOwners.length === 0) {
    issues.push({
      code: 'no_active_owner',
      severity: 'error',
      count: 1,
      repairAction: null,
      details: 'No active OWNER member is assigned to this workspace.',
    });
  }

  const roleIdSet = new Set(roles.map((r) => r.id));
  const unlinkedMembers = members.filter(
    (m) => !m.organizationRoleId || !roleIdSet.has(m.organizationRoleId),
  );
  if (unlinkedMembers.length > 0) {
    issues.push({
      code: 'members_missing_role_link',
      severity: 'warning',
      count: unlinkedMembers.length,
      repairAction: 'repair_system_roles',
      details: `${unlinkedMembers.length} member(s) are not linked to an organization role.`,
    });
  }

  const isExpiredNonStripe = Boolean(
    subscription &&
      subscription.plan !== 'FREE' &&
      (subscription.provider !== 'STRIPE' || !subscription.stripeSubscriptionId) &&
      subscription.currentPeriodEnd &&
      subscription.currentPeriodEnd.getTime() <= now.getTime(),
  );
  const isExpiredPastDueStripe = Boolean(
    subscription &&
      subscription.plan !== 'FREE' &&
      subscription.provider === 'STRIPE' &&
      subscription.stripeSubscriptionId &&
      subscription.status === 'PAST_DUE' &&
      isStripePastDueExpired(subscription, now),
  );
  const planMismatch = Boolean(
    (subscription && subscription.plan !== tenantPlan) ||
      (tenantPlan !== 'FREE' && !subscription) ||
      (tenantPlan !== 'FREE' && subscription?.status === 'CANCELED') ||
      isExpiredNonStripe ||
      isExpiredPastDueStripe,
  );
  if (planMismatch) {
    issues.push({
      code: 'plan_subscription_mismatch',
      severity: 'error',
      count: 1,
      repairAction: 'sync_plan_subscription',
      details: subscription
        ? `Workspace plan (${tenantPlan}) is out of sync with subscription (${subscription.plan}, ${subscription.status}).`
        : `Workspace is on ${tenantPlan} without an active subscription record.`,
    });
  }

  const stuckOnboarding = members.filter(
    (m) => m.status === 'ACTIVE' && !m.user.onboardingCompletedAt,
  );
  if (stuckOnboarding.length > 0) {
    issues.push({
      code: 'stuck_onboarding_users',
      severity: 'warning',
      count: stuckOnboarding.length,
      repairAction: 'complete_member_onboarding',
      details: `${stuckOnboarding.length} active member(s) have incomplete onboarding.`,
    });
  }

  const orphanedTotal =
    orphanLeads +
    orphanContacts +
    orphanAccounts +
    orphanDeals +
    orphanActivities +
    orphanCampaigns;
  if (orphanedTotal > 0) {
    issues.push({
      code: 'orphaned_record_owners',
      severity: 'warning',
      count: orphanedTotal,
      repairAction: 'clear_orphaned_owners',
      details: `${orphanedTotal} CRM record(s) reference owners who are no longer in this workspace.`,
    });
  }

  if (expiredInvitesCount > 0) {
    issues.push({
      code: 'expired_pending_invitations',
      severity: 'warning',
      count: expiredInvitesCount,
      repairAction: 'expire_stale_invitations',
      details: `${expiredInvitesCount} pending invitation(s) have already expired.`,
    });
  }

  if (stalePaymentsCount > 0) {
    issues.push({
      code: 'stale_bank_payments',
      severity: 'warning',
      count: stalePaymentsCount,
      repairAction: 'expire_stale_payments',
      details: `${stalePaymentsCount} open bank transfer(s) are older than 7 days.`,
    });
  }

  return issues;
}

export async function runTenantRepairAction(
  tx: TenantTransactionClient,
  tenantId: string,
  action: RepairActionKey,
  options: { reassignOrphanedToUserId?: string | null },
): Promise<{ fixedCount: number; summary: string }> {
  const now = new Date();

  switch (action) {
    case 'repair_system_roles': {
      let fixed = 0;
      const existingRoles = await tx.organizationRole.findMany({
        where: { tenantId },
        select: { id: true, slug: true, baseRole: true, isSystem: true },
      });
      const bySlug = new Map(existingRoles.map((r) => [r.slug, r.id]));
      const byBase = new Map<MemberRole, string>();
      for (const r of existingRoles) {
        if (r.isSystem) byBase.set(r.baseRole, r.id);
      }

      for (const def of SYSTEM_ROLE_DEFINITIONS) {
        if (!bySlug.has(def.slug)) {
          const created = await tx.organizationRole.create({
            data: {
              tenantId,
              slug: def.slug,
              name: def.name,
              description: def.description,
              isSystem: true,
              baseRole: def.baseRole,
              permissions: [...def.permissions],
            },
          });
          bySlug.set(def.slug, created.id);
          byBase.set(def.baseRole, created.id);
          fixed += 1;
        }
      }

      const validRoleIds = new Set(bySlug.values());
      const members = await tx.tenantMember.findMany({
        where: { tenantId },
        select: { id: true, role: true, organizationRoleId: true },
      });

      for (const member of members) {
        if (
          !member.organizationRoleId ||
          !validRoleIds.has(member.organizationRoleId)
        ) {
          const fallbackId =
            byBase.get(member.role) ?? bySlug.get(member.role.toLowerCase());
          if (fallbackId) {
            await tx.tenantMember.update({
              where: { id: member.id },
              data: { organizationRoleId: fallbackId },
            });
            fixed += 1;
          }
        }
      }

      return {
        fixedCount: fixed,
        summary:
          fixed > 0
            ? `Restored/linked ${fixed} system role or member role assignment(s).`
            : 'All system roles and member role links are intact.',
      };
    }

    case 'sync_plan_subscription': {
      const [tenant, sub] = await Promise.all([
        tx.tenant.findUnique({
          where: { id: tenantId },
          select: { plan: true },
        }),
        tx.billingSubscription.findUnique({
          where: { tenantId },
        }),
      ]);
      if (!tenant) {
        return { fixedCount: 0, summary: 'Workspace not found.' };
      }

      const isExpired = Boolean(
        sub &&
          sub.plan !== 'FREE' &&
          (sub.provider !== 'STRIPE' || !sub.stripeSubscriptionId) &&
          sub.currentPeriodEnd &&
          sub.currentPeriodEnd.getTime() <= now.getTime(),
      );
      const isPastDueExpired = Boolean(
        sub &&
          sub.plan !== 'FREE' &&
          sub.provider === 'STRIPE' &&
          sub.stripeSubscriptionId &&
          sub.status === 'PAST_DUE' &&
          isStripePastDueExpired(sub, now),
      );

      if (!sub) {
        if (tenant.plan !== 'FREE') {
          await tx.tenant.update({
            where: { id: tenantId },
            data: { plan: 'FREE' },
          });
          return {
            fixedCount: 1,
            summary: `Downgraded workspace from ${tenant.plan} to FREE (no subscription record existed).`,
          };
        }
        return {
          fixedCount: 0,
          summary: 'Plan and subscription state already match.',
        };
      }

      if (isExpired || isPastDueExpired || sub.status === 'CANCELED') {
        let changed = 0;
        if (
          sub.stripeSubscriptionId &&
          sub.status !== 'CANCELED' &&
          getStripeConfig().enabled
        ) {
          await cancelStripeSubscription(sub.stripeSubscriptionId).catch(
            () => undefined,
          );
        }
        if (sub.plan !== 'FREE' || sub.status !== 'CANCELED' || sub.stripeSubscriptionId) {
          await tx.billingSubscription.update({
            where: { tenantId },
            data: {
              plan: 'FREE',
              status: 'CANCELED',
              cancelAtPeriodEnd: false,
              stripeSubscriptionId: null,
            },
          });
          changed += 1;
        }
        if (tenant.plan !== 'FREE') {
          await tx.tenant.update({
            where: { id: tenantId },
            data: { plan: 'FREE' },
          });
          changed += 1;
        }
        return {
          fixedCount: changed,
          summary:
            changed > 0
              ? 'Synced expired/canceled subscription to FREE.'
              : 'Plan and subscription state already match.',
        };
      }

      if (tenant.plan !== sub.plan) {
        await tx.tenant.update({
          where: { id: tenantId },
          data: { plan: sub.plan },
        });
        return {
          fixedCount: 1,
          summary: `Synced workspace plan from ${tenant.plan} to ${sub.plan}.`,
        };
      }

      return {
        fixedCount: 0,
        summary: 'Plan and subscription state already match.',
      };
    }

    case 'expire_stale_invitations': {
      const res = await tx.organizationInvitation.updateMany({
        where: { tenantId, status: 'PENDING', expiresAt: { lte: now } },
        data: { status: 'EXPIRED' },
      });
      return {
        fixedCount: res.count,
        summary:
          res.count > 0
            ? `Expired ${res.count} past-due pending invitation(s).`
            : 'No expired pending invitations found.',
      };
    }

    case 'expire_stale_payments': {
      const cutoff = new Date(now.getTime() - STALE_PAYMENT_MS);
      const res = await tx.billingPayment.updateMany({
        where: {
          tenantId,
          provider: 'BANK',
          status: { in: ['PENDING', 'AWAITING_REVIEW'] },
          createdAt: { lte: cutoff },
        },
        data: { status: 'EXPIRED' },
      });
      return {
        fixedCount: res.count,
        summary:
          res.count > 0
            ? `Expired ${res.count} stale bank transfer request(s).`
            : 'No stale bank transfers found.',
      };
    }

    case 'clear_orphaned_owners': {
      const members = await tx.tenantMember.findMany({
        where: { tenantId },
        select: { userId: true, status: true },
      });
      const memberIds = members.map((m) => m.userId);
      const requestedOwnerId =
        typeof options.reassignOrphanedToUserId === 'string'
          ? options.reassignOrphanedToUserId.trim()
          : '';
      if (
        requestedOwnerId &&
        !members.some(
          (m) => m.userId === requestedOwnerId && m.status === 'ACTIVE',
        )
      ) {
        throw new BadRequestException(
          'Reassignment target must be an active member of this workspace',
        );
      }
      const targetOwnerId = requestedOwnerId || null;

      const where =
        memberIds.length > 0
          ? { tenantId, ownerId: { not: null, notIn: memberIds } }
          : { tenantId, ownerId: { not: null } };

      const [leads, contacts, accounts, deals, activities, campaigns] =
        await Promise.all([
          tx.lead.updateMany({ where, data: { ownerId: targetOwnerId } }),
          tx.contact.updateMany({ where, data: { ownerId: targetOwnerId } }),
          tx.account.updateMany({ where, data: { ownerId: targetOwnerId } }),
          tx.deal.updateMany({ where, data: { ownerId: targetOwnerId } }),
          tx.activity.updateMany({ where, data: { ownerId: targetOwnerId } }),
          tx.campaign.updateMany({ where, data: { ownerId: targetOwnerId } }),
        ]);

      const total =
        leads.count +
        contacts.count +
        accounts.count +
        deals.count +
        activities.count +
        campaigns.count;

      return {
        fixedCount: total,
        summary:
          total > 0
            ? targetOwnerId
              ? `Reassigned ${total} orphaned record(s) to the selected owner.`
              : `Cleared orphaned owner reference on ${total} record(s).`
            : 'No orphaned record owners found.',
      };
    }

    case 'complete_member_onboarding': {
      const members = await tx.tenantMember.findMany({
        where: { tenantId, status: 'ACTIVE' },
        select: { userId: true, user: { select: { onboardingCompletedAt: true } } },
      });
      const stuckUserIds = members
        .filter((m) => !m.user.onboardingCompletedAt)
        .map((m) => m.userId);

      if (stuckUserIds.length === 0) {
        return {
          fixedCount: 0,
          summary: 'All active members have completed onboarding.',
        };
      }

      const res = await tx.user.updateMany({
        where: { id: { in: stuckUserIds }, onboardingCompletedAt: null },
        data: { onboardingCompletedAt: now },
      });
      return {
        fixedCount: res.count,
        summary: `Marked onboarding complete for ${res.count} stuck user(s).`,
      };
    }
  }
}
