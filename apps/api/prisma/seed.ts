import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import {
  ActivityStatus,
  CallDirection,
  type LeadRating,
  type LeadSource,
  type LeadStatus,
  PrismaClient,
} from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/auth/password.util.js';
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSIONS,
  SYSTEM_ROLE_DEFINITIONS,
} from '../src/rbac/permissions.constants.js';
import {
  ACCOUNT_TYPE_CYCLE,
  ACTIVITY_PRIORITY_CYCLE,
  ACTIVITY_STATUS_CYCLE,
  CALL_RESULTS,
  CALL_SUBJECTS,
  CAMPAIGN_NAMES,
  CAMPAIGN_STATUS_CYCLE,
  CAMPAIGN_TYPE_CYCLE,
  CONTACT_DEPARTMENTS,
  CONTACT_STATUS_CYCLE,
  DEAL_DESCRIPTION_CYCLE,
  DEAL_STAGE_CYCLE,
  DEAL_TITLE_CYCLE,
  EXTRA_COMPANIES,
  FIRST_NAMES,
  LAST_NAMES,
  MEETING_SUBJECTS,
  RATING_CYCLE,
  SAMPLE_LEADS,
  SOURCE_CYCLE,
  STATUS_CYCLE,
  TASK_SUBJECTS,
} from './seed-data.js';

const DEMO_PASSWORD = 'Velora123!';
const DEMO_PASSWORD_HASH = hashPassword(DEMO_PASSWORD);

const connectionString =
  process.env.DIRECT_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/velora_crm?schema=public';

const pool = new pg.Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

function accountDomain(row: SeedLeadRow): string {
  return (
    row.website?.replace(/^https?:\/\//, '').replace(/\/.*$/, '') ||
    `${row.company.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example.com`
  );
}

function accountSeedFields(row: SeedLeadRow, idx: number) {
  const domain = accountDomain(row);
  return {
    domain,
    ownerId: row.ownerId,
    type: ACCOUNT_TYPE_CYCLE[idx % ACCOUNT_TYPE_CYCLE.length],
    industry: row.industry,
    email: `hello@${domain}`,
    phone: row.phone,
    website: row.website,
    noOfEmployees: row.noOfEmployees,
    annualRevenue: row.annualRevenue,
    country: row.country,
    building: row.building,
    street: row.street,
    city: row.city,
    state: row.state,
    zipCode: row.zipCode,
    coordinates: row.coordinates,
    description: `Enterprise account in ${row.industry ?? 'CRM'} (${
      row.city ?? row.country ?? 'Global'
    }).`,
  };
}

interface SeedLeadRow {
  tenantId: string;
  ownerId: string;
  firstName?: string | null;
  lastName: string;
  company: string;
  title?: string | null;
  email?: string | null;
  secondaryEmail?: string | null;
  phone?: string | null;
  mobile?: string | null;
  fax?: string | null;
  website?: string | null;
  leadSource?: LeadSource;
  leadStatus?: LeadStatus;
  industry?: string | null;
  noOfEmployees?: number | null;
  annualRevenue?: string | null;
  rating?: LeadRating | null;
  emailOptOut?: boolean;
  skypeId?: string | null;
  twitter?: string | null;
  country?: string | null;
  building?: string | null;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  coordinates?: string | null;
  description?: string | null;
}

async function main() {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_PROD_SEED !== 'true'
  ) {
    throw new Error(
      'Refusing to run demo seed in production without ALLOW_PROD_SEED=true',
    );
  }
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'velora' },
    update: { name: 'Velora HQ', status: 'ACTIVE' },
    create: {
      name: 'Velora HQ',
      slug: 'velora',
      plan: 'PRO',
      status: 'ACTIVE',
      defaultLocale: 'en',
      timezone: 'America/New_York',
      defaultCurrency: 'USD',
      dateFormat: 'YYYY-MM-DD',
      timeFormat: '24h',
      weekStartsOn: 1,
      fiscalYearStartMonth: 1,
      industry: 'SaaS',
      website: 'https://velora.io',
      phone: '+1-415-555-0100',
      description: 'Velora HQ multi-tenant revenue operations workspace.',
    },
  });


  const ownerSpecs = [
    {
      email: 'maya.lin@velora.io',
      name: 'Maya Lin',
      role: 'OWNER' as const,
      roleSlug: 'owner',
      jobTitle: 'Chief Executive Officer',
      department: 'Executive',
    },
    {
      email: 'daniel.park@velora.io',
      name: 'Daniel Park',
      role: 'ADMIN' as const,
      roleSlug: 'admin',
      jobTitle: 'VP of Revenue Operations',
      department: 'Operations',
    },
    {
      email: 'sofia.alvarez@velora.io',
      name: 'Sofia Alvarez',
      role: 'MEMBER' as const,
      roleSlug: 'member',
      jobTitle: 'Senior Account Executive',
      department: 'Sales',
    },
    {
      email: 'liam.chen@velora.io',
      name: 'Liam Chen',
      role: 'VIEWER' as const,
      roleSlug: 'viewer',
      jobTitle: 'Revenue Analyst',
      department: 'Finance',
    },
  ];

  const owners: { id: string; name: string }[] = [];
  for (const spec of ownerSpecs) {
    const user = await prisma.user.upsert({
      where: { email: spec.email },
      update: { name: spec.name },
      create: {
        email: spec.email,
        name: spec.name,
        passwordHash: DEMO_PASSWORD_HASH,
      },
    });
    owners.push({ id: user.id, name: user.name });
  }

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenant.id}, true)`;

    const subscriptionStart = new Date();
    const subscriptionEnd = new Date(subscriptionStart);
    subscriptionEnd.setFullYear(subscriptionEnd.getFullYear() + 1);
    await tx.billingSubscription.upsert({
      where: { tenantId: tenant.id },
      update: {},
      create: {
        tenantId: tenant.id,
        plan: 'PRO',
        status: 'ACTIVE',
        interval: 'YEARLY',
        currentPeriodStart: subscriptionStart,
        currentPeriodEnd: subscriptionEnd,
      },
    });

    const roleIdBySlug = new Map<string, string>();
    for (const def of SYSTEM_ROLE_DEFINITIONS) {
      const role = await tx.organizationRole.upsert({
        where: { tenantId_slug: { tenantId: tenant.id, slug: def.slug } },
        update: {
          name: def.name,
          description: def.description,
          isSystem: true,
          baseRole: def.baseRole,
        },
        create: {
          tenantId: tenant.id,
          slug: def.slug,
          name: def.name,
          description: def.description,
          isSystem: true,
          baseRole: def.baseRole,
          permissions: [...def.permissions],
        },
      });
      roleIdBySlug.set(role.slug, role.id);
    }

    const salesManagerRole = await tx.organizationRole.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: 'sales-manager' } },
      update: {},
      create: {
        tenantId: tenant.id,
        slug: 'sales-manager',
        name: 'Sales Manager',
        description:
          'Leads sales pipeline execution and invites new sales reps without full organization admin privileges.',
        isSystem: false,
        baseRole: 'MEMBER',
        permissions: [
          ...DEFAULT_ROLE_PERMISSIONS.MEMBER,
          PERMISSIONS.INVITATIONS_READ,
          PERMISSIONS.INVITATIONS_CREATE,
        ],
      },
    });
    roleIdBySlug.set(salesManagerRole.slug, salesManagerRole.id);

    for (let i = 0; i < owners.length; i++) {
      const spec = ownerSpecs[i];
      await tx.tenantMember.upsert({
        where: { tenantId_userId: { tenantId: tenant.id, userId: owners[i].id } },
        update: {
          role: spec.role,
          organizationRoleId: roleIdBySlug.get(spec.roleSlug) ?? null,
          jobTitle: spec.jobTitle,
          department: spec.department,
        },
        create: {
          tenantId: tenant.id,
          userId: owners[i].id,
          role: spec.role,
          status: 'ACTIVE',
          organizationRoleId: roleIdBySlug.get(spec.roleSlug) ?? null,
          jobTitle: spec.jobTitle,
          department: spec.department,
        },
      });
    }

    const existingInviteCount = await tx.organizationInvitation.count({
      where: { tenantId: tenant.id },
    });
    if (existingInviteCount === 0) {
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await tx.organizationInvitation.createMany({
        data: [
          {
            tenantId: tenant.id,
            email: 'alex.rivera@northstar.io',
            role: 'MEMBER',
            organizationRoleId: roleIdBySlug.get('sales-manager') ?? null,
            token: randomBytes(32).toString('hex'),
            status: 'PENDING',
            message: 'Welcome to the Velora HQ sales team! Join to manage EMEA accounts.',
            invitedById: owners[0].id,
            expiresAt,
          },
          {
            tenantId: tenant.id,
            email: 'minh.nguyen@velora.io',
            role: 'VIEWER',
            organizationRoleId: roleIdBySlug.get('viewer') ?? null,
            token: randomBytes(32).toString('hex'),
            status: 'PENDING',
            message: 'Read-only access for Q4 revenue audit.',
            invitedById: owners[1].id,
            expiresAt,
          },
        ],
      });
    }

    const existingAuditCount = await tx.organizationAuditLog.count({
      where: { tenantId: tenant.id },
    });
    if (existingAuditCount === 0) {
      await tx.organizationAuditLog.createMany({
        data: [
          {
            tenantId: tenant.id,
            actorId: owners[0].id,
            action: 'ROLE_CREATED',
            targetType: 'ROLE',
            targetId: salesManagerRole.id,
            targetLabel: salesManagerRole.name,
            metadata: { permissionsCount: salesManagerRole.permissions.length },
          },
          {
            tenantId: tenant.id,
            actorId: owners[0].id,
            action: 'INVITATION_CREATED',
            targetType: 'INVITATION',
            targetLabel: 'alex.rivera@northstar.io',
            metadata: { role: 'Sales Manager' },
          },
        ],
      });
    }

    const rows: SeedLeadRow[] = [
      ...SAMPLE_LEADS.map((lead, idx) => ({
        ...lead,
        tenantId: tenant.id,
        ownerId: owners[idx % owners.length].id,
      })),
      ...EXTRA_COMPANIES.map(([company, industry, country, city, state, employees, revenue], idx) => {
        const firstName = FIRST_NAMES[idx % FIRST_NAMES.length];
        const lastName = LAST_NAMES[idx % LAST_NAMES.length];
        const slug = company.toLowerCase().replace(/[^a-z0-9]+/g, '');
        return {
          tenantId: tenant.id,
          ownerId: owners[(idx + 1) % owners.length].id,
          firstName,
          lastName,
          company,
          title: idx % 3 === 0 ? 'VP of Sales' : idx % 3 === 1 ? 'Head of Growth' : 'Director of Operations',
          email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${slug}.com`,
          phone: `+1-415-555-${String(2000 + idx).slice(-4)}`,
          mobile: `+1-628-555-${String(3000 + idx).slice(-4)}`,
          website: `https://${slug}.com`,
          leadSource: SOURCE_CYCLE[idx % SOURCE_CYCLE.length],
          leadStatus: STATUS_CYCLE[idx % STATUS_CYCLE.length],
          industry,
          noOfEmployees: employees,
          annualRevenue: revenue,
          rating: RATING_CYCLE[idx % RATING_CYCLE.length],
          emailOptOut: idx % 11 === 0,
          country,
          city,
          state,
          zipCode: String(10010 + idx * 37),
          description: `Prospective enterprise CRM account in ${industry} (${city}, ${country}).`,
        };
      }),
    ];

    const existingContactCount = await tx.contact.count({
      where: { tenantId: tenant.id },
    });

    if (existingContactCount === 0) {
      const accountIds = new Map<string, string>();

      for (const [idx, row] of rows.entries()) {
        if (accountIds.has(row.company)) continue;
        const fields = accountSeedFields(row, idx);
        const account = await tx.account.upsert({
          where: {
            tenantId_domain: { tenantId: tenant.id, domain: fields.domain },
          },
          update: { name: row.company, ...fields },
          create: { tenantId: tenant.id, name: row.company, ...fields },
        });
        accountIds.set(row.company, account.id);
      }

      await tx.contact.createMany({
        data: rows.map((row, idx) => ({
          tenantId: tenant.id,
          ownerId: row.ownerId,
          accountId: accountIds.get(row.company) ?? null,
          firstName: row.firstName ?? 'Unknown',
          lastName: row.lastName,
          email: row.email ?? `contact.${idx}@example.com`,
          secondaryEmail: row.secondaryEmail ?? null,
          phone: row.phone ?? null,
          mobile: row.mobile ?? null,
          fax: row.fax ?? null,
          website: row.website ?? null,
          title: row.title ?? null,
          department: CONTACT_DEPARTMENTS[idx % CONTACT_DEPARTMENTS.length],
          status: CONTACT_STATUS_CYCLE[idx % CONTACT_STATUS_CYCLE.length],
          emailOptOut: row.emailOptOut ?? false,
          skypeId: row.skypeId ?? null,
          twitter: row.twitter ?? null,
          country: row.country ?? null,
          building: row.building ?? null,
          street: row.street ?? null,
          city: row.city ?? null,
          state: row.state ?? null,
          zipCode: row.zipCode ?? null,
          coordinates: row.coordinates ?? null,
          description: row.description ?? null,
        })),
      });
      console.log(
        `Seeded tenant "velora" with ${rows.length} contacts and their accounts.`,
      );
    } else {
      console.log(
        `Tenant "velora" already has ${existingContactCount} contacts — skipping contact seed.`,
      );
    }

    const existingDealCount = await tx.deal.count({
      where: { tenantId: tenant.id },
    });

    if (existingDealCount === 0) {
      const dealContacts = await tx.contact.findMany({
        where: { tenantId: tenant.id },
        include: { account: { select: { name: true } } },
        orderBy: { createdAt: 'asc' },
        take: 24,
      });

      await tx.deal.createMany({
        data: dealContacts.map((contact, idx) => ({
          tenantId: tenant.id,
          ownerId: contact.ownerId,
          accountId: contact.accountId,
          contactId: contact.id,
          title: `${contact.account?.name ?? contact.lastName} — ${
            DEAL_TITLE_CYCLE[idx % DEAL_TITLE_CYCLE.length]
          }`,
          valueCents: 2_500_000 + idx * 1_250_000,
          currency: 'USD',
          stage: DEAL_STAGE_CYCLE[idx % DEAL_STAGE_CYCLE.length],
          expectedCloseAt: new Date(Date.UTC(2027, idx % 12, 15)),
          description:
            DEAL_DESCRIPTION_CYCLE[idx % DEAL_DESCRIPTION_CYCLE.length],
        })),
      });
      console.log(
        `Seeded tenant "velora" with ${dealContacts.length} deals.`,
      );
    } else {
      console.log(
        `Tenant "velora" already has ${existingDealCount} deals — skipping deal seed.`,
      );
    }

    const activityContacts = await tx.contact.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'asc' },
      take: 12,
    });
    const activityDeals = await tx.deal.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'asc' },
      take: 24,
    });

    const existingActivityCount = await tx.activity.count({
      where: { tenantId: tenant.id, type: { in: ['TASK', 'MEETING', 'CALL'] } },
    });

    if (existingActivityCount === 0) {
      const contactAt = (idx: number) =>
        activityContacts[idx % Math.max(activityContacts.length, 1)] ?? null;
      const dealAt = (idx: number) =>
        activityDeals[idx % Math.max(activityDeals.length, 1)] ?? null;

      const taskRows = TASK_SUBJECTS.map((subject, idx) => {
        const contact = contactAt(idx);
        const deal = dealAt(idx);
        const status =
          ACTIVITY_STATUS_CYCLE[idx % ACTIVITY_STATUS_CYCLE.length];
        const dueAt = new Date(Date.UTC(2027, idx % 6, 10 + idx));
        return {
          tenantId: tenant.id,
          type: 'TASK' as const,
          ownerId: contact?.ownerId ?? owners[idx % owners.length].id,
          accountId: contact?.accountId ?? deal?.accountId ?? null,
          contactId: contact?.id ?? null,
          dealId: deal?.id ?? null,
          subject,
          body: 'Follow up with the account team and update the deal record.',
          priority:
            ACTIVITY_PRIORITY_CYCLE[idx % ACTIVITY_PRIORITY_CYCLE.length],
          status,
          dueAt,
          completedAt: status === ActivityStatus.COMPLETED ? dueAt : null,
        };
      });

      const meetingRows = MEETING_SUBJECTS.map((subject, idx) => {
        const contact = contactAt(idx + 2);
        const deal = dealAt(idx + 2);
        const status =
          ACTIVITY_STATUS_CYCLE[(idx + 1) % ACTIVITY_STATUS_CYCLE.length];
        const startAt = new Date(Date.UTC(2027, idx % 6, 14, 15, 0, 0));
        const endAt = new Date(startAt.getTime() + 45 * 60 * 1000);
        return {
          tenantId: tenant.id,
          type: 'MEETING' as const,
          ownerId: contact?.ownerId ?? owners[(idx + 1) % owners.length].id,
          accountId: contact?.accountId ?? deal?.accountId ?? null,
          contactId: contact?.id ?? null,
          dealId: deal?.id ?? null,
          subject,
          body: 'Review current requirements and agree on next steps.',
          priority:
            ACTIVITY_PRIORITY_CYCLE[(idx + 1) % ACTIVITY_PRIORITY_CYCLE.length],
          status,
          location: idx % 2 === 0 ? 'Google Meet' : 'Customer office',
          startAt,
          endAt,
          completedAt: status === ActivityStatus.COMPLETED ? endAt : null,
        };
      });

      const callRows = CALL_SUBJECTS.map((subject, idx) => {
        const contact = contactAt(idx + 4);
        const deal = dealAt(idx + 4);
        const status =
          ACTIVITY_STATUS_CYCLE[(idx + 2) % ACTIVITY_STATUS_CYCLE.length];
        const startAt = new Date(Date.UTC(2027, idx % 6, 9, 10 + idx, 0, 0));
        return {
          tenantId: tenant.id,
          type: 'CALL' as const,
          ownerId: contact?.ownerId ?? owners[(idx + 2) % owners.length].id,
          accountId: contact?.accountId ?? deal?.accountId ?? null,
          contactId: contact?.id ?? null,
          dealId: deal?.id ?? null,
          subject,
          body: 'Logged by the account owner after the call.',
          priority:
            ACTIVITY_PRIORITY_CYCLE[(idx + 2) % ACTIVITY_PRIORITY_CYCLE.length],
          status,
          startAt,
          durationMinutes: 10 + idx * 5,
          callDirection:
            idx % 3 === 0 ? CallDirection.INBOUND : CallDirection.OUTBOUND,
          callResult: CALL_RESULTS[idx % CALL_RESULTS.length],
          completedAt: status === ActivityStatus.COMPLETED ? startAt : null,
        };
      });

      await tx.activity.createMany({
        data: [...taskRows, ...meetingRows, ...callRows],
      });
      console.log(
        `Seeded tenant "velora" with ${taskRows.length} tasks, ${meetingRows.length} meetings, and ${callRows.length} calls.`,
      );
    } else {
      console.log(
        `Tenant "velora" already has ${existingActivityCount} tasks/meetings/calls — skipping activity seed.`,
      );
    }

    const existingCampaignCount = await tx.campaign.count({
      where: { tenantId: tenant.id },
    });

    if (existingCampaignCount === 0) {
      await tx.campaign.createMany({
        data: CAMPAIGN_NAMES.map((name, idx) => ({
          tenantId: tenant.id,
          ownerId: owners[idx % owners.length].id,
          name,
          type: CAMPAIGN_TYPE_CYCLE[idx % CAMPAIGN_TYPE_CYCLE.length],
          status: CAMPAIGN_STATUS_CYCLE[idx % CAMPAIGN_STATUS_CYCLE.length],
          startDate: new Date(Date.UTC(2027, idx % 12, 1)),
          endDate: new Date(Date.UTC(2027, idx % 12, 28)),
          budget: 15000 + idx * 7500,
          expectedRevenue: 120000 + idx * 45000,
          description:
            'Demand generation campaign aligned to the regional sales plan.',
        })),
      });
      console.log(
        `Seeded tenant "velora" with ${CAMPAIGN_NAMES.length} campaigns.`,
      );
    } else {
      console.log(
        `Tenant "velora" already has ${existingCampaignCount} campaigns — skipping campaign seed.`,
      );
    }

    const unownedAccountCount = await tx.account.count({
      where: { tenantId: tenant.id, ownerId: null },
    });
    if (unownedAccountCount > 0) {
      let enrichedAccountCount = 0;
      for (const [idx, row] of rows.entries()) {
        const fields = accountSeedFields(row, idx);
        const account = await tx.account.findFirst({
          where: { tenantId: tenant.id, domain: fields.domain },
          select: { id: true, ownerId: true },
        });
        if (!account || account.ownerId) continue;
        await tx.account.update({
          where: { id: account.id },
          data: { name: row.company, ...fields },
        });
        enrichedAccountCount += 1;
      }
      if (enrichedAccountCount > 0) {
        console.log(
          `Enriched ${enrichedAccountCount} accounts with owner and profile data.`,
        );
      }
    }

    const existingLeadCount = await tx.lead.count({
      where: { tenantId: tenant.id },
    });
    if (existingLeadCount > 0) {
      console.log(
        `Tenant "velora" already has ${existingLeadCount} leads — skipping lead seed.`,
      );
      return;
    }

    await tx.lead.createMany({ data: rows });
    console.log(`Seeded tenant "velora" (${tenant.id}) with ${owners.length} members and ${rows.length} leads.`);
  }, { maxWait: 10_000, timeout: 120_000 });
}

try {
  await main();
  console.log(`Demo password for seeded accounts: ${DEMO_PASSWORD}`);
} finally {
  await prisma.$disconnect();
  await pool.end();
}
