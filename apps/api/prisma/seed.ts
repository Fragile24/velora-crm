import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import {
  AccountType,
  ActivityPriority,
  ActivityStatus,
  CallDirection,
  CampaignStatus,
  CampaignType,
  ContactStatus,
  DealStage,
  LeadRating,
  LeadSource,
  LeadStatus,
  PrismaClient,
} from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/auth/password.util.js';
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSIONS,
  SYSTEM_ROLE_DEFINITIONS,
} from '../src/rbac/permissions.constants.js';

const DEMO_PASSWORD = 'Velora123!';
const DEMO_PASSWORD_HASH = hashPassword(DEMO_PASSWORD);

const connectionString =
  process.env.DIRECT_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/velora_crm?schema=public';

const pool = new pg.Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const SAMPLE_LEADS = [
  {
    firstName: 'Elena',
    lastName: 'Vance',
    company: 'Northstar Robotics',
    title: 'VP of Operations',
    email: 'elena.vance@northstar-robotics.io',
    secondaryEmail: 'e.vance@personal.io',
    phone: '+1-415-555-0141',
    mobile: '+1-415-555-0191',
    fax: '+1-415-555-0100',
    website: 'https://northstar-robotics.io',
    leadSource: LeadSource.TRADE_SHOW,
    leadStatus: LeadStatus.PRE_QUALIFIED,
    industry: 'Manufacturing',
    noOfEmployees: 420,
    annualRevenue: '18500000.00',
    rating: LeadRating.HOT,
    emailOptOut: false,
    skypeId: 'elena.northstar',
    twitter: '@elenavance',
    country: 'United States',
    building: 'Suite 900, Pier 70',
    street: '420 22nd Street',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94107',
    coordinates: '37.7582, -122.3853',
    description:
      'Met at Automate Expo. Evaluating multi-site CRM rollout for Q2 across 4 manufacturing hubs.',
  },
  {
    firstName: 'Marcus',
    lastName: 'Okafor',
    company: 'Helios Cloud Systems',
    title: 'Chief Revenue Officer',
    email: 'm.okafor@helioscloud.com',
    phone: '+1-212-555-0174',
    mobile: '+1-917-555-0132',
    website: 'https://helioscloud.com',
    leadSource: LeadSource.WEBSITE,
    leadStatus: LeadStatus.CONTACTED,
    industry: 'SaaS',
    noOfEmployees: 185,
    annualRevenue: '12400000.00',
    rating: LeadRating.HOT,
    emailOptOut: false,
    twitter: '@marcusokafor',
    country: 'United States',
    building: 'Floor 24',
    street: '140 Broadway',
    city: 'New York',
    state: 'NY',
    zipCode: '10005',
    coordinates: '40.7088, -74.0101',
    description:
      'Inbound enterprise demo request. Needs row-level multi-tenant isolation for regional sales pods.',
  },
  {
    firstName: 'Hannah',
    lastName: 'Lindqvist',
    company: 'Fjord Biotech AB',
    title: 'Head of Commercial',
    email: 'hannah@fjordbiotech.se',
    phone: '+46-8-555-0182',
    website: 'https://fjordbiotech.se',
    leadSource: LeadSource.PARTNER,
    leadStatus: LeadStatus.NEW,
    industry: 'Healthcare',
    noOfEmployees: 95,
    annualRevenue: '6200000.00',
    rating: LeadRating.WARM,
    emailOptOut: false,
    country: 'Sweden',
    building: 'House 4B',
    street: 'Sveavägen 98',
    city: 'Stockholm',
    state: 'Stockholm',
    zipCode: '113 50',
    coordinates: '59.3452, 18.0558',
    description: 'Referred by Nordic implementation partner for clinical pipeline tracking.',
  },
  {
    firstName: 'Kenji',
    lastName: 'Takahashi',
    company: 'Kuroda Logistics',
    title: 'Director of IT',
    email: 'k.takahashi@kuroda-logistics.jp',
    phone: '+81-3-5550-0114',
    mobile: '+81-90-5550-0194',
    website: 'https://kuroda-logistics.jp',
    leadSource: LeadSource.EXTERNAL_REFERRAL,
    leadStatus: LeadStatus.ATTEMPTED_TO_CONTACT,
    industry: 'Logistics',
    noOfEmployees: 1200,
    annualRevenue: '84000000.00',
    rating: LeadRating.ACTIVE,
    emailOptOut: true,
    skypeId: 'kenji.kuroda',
    country: 'Japan',
    building: 'Marunouchi Park Bldg 15F',
    street: '2-6-1 Marunouchi',
    city: 'Tokyo',
    state: 'Tokyo',
    zipCode: '100-6915',
    coordinates: '35.6795, 139.7615',
    description: 'Prefers direct phone outreach; opted out of automated marketing campaigns.',
  },
  {
    firstName: 'Priya',
    lastName: 'Nair',
    company: 'Solis FinTech',
    title: 'Founder & CEO',
    email: 'priya@solisfintech.co.uk',
    phone: '+44-20-7946-0199',
    website: 'https://solisfintech.co.uk',
    leadSource: LeadSource.WEB_DOWNLOAD,
    leadStatus: LeadStatus.PRE_QUALIFIED,
    industry: 'Finance',
    noOfEmployees: 64,
    annualRevenue: '4900000.00',
    rating: LeadRating.HOT,
    emailOptOut: false,
    twitter: '@priyanair_fin',
    country: 'United Kingdom',
    building: 'Level 8, Moor Place',
    street: '1 Fore Street Avenue',
    city: 'London',
    state: 'Greater London',
    zipCode: 'EC2Y 9DT',
    coordinates: '51.5186, -0.0906',
    description: 'Downloaded multi-tenant security whitepaper; scheduled technical review.',
  },
  {
    firstName: 'Lucas',
    lastName: 'Ferreira',
    company: 'Verde Energia',
    title: 'Sales Operations Lead',
    email: 'lucas.ferreira@verdeenergia.com.br',
    phone: '+55-11-5555-0148',
    website: 'https://verdeenergia.com.br',
    leadSource: LeadSource.COLD_CALL,
    leadStatus: LeadStatus.CONTACT_IN_FUTURE,
    industry: 'Energy',
    noOfEmployees: 310,
    annualRevenue: '27500000.00',
    rating: LeadRating.WARM,
    emailOptOut: false,
    country: 'Brazil',
    building: 'Torre Sul, Conj 1204',
    street: 'Av. Brigadeiro Faria Lima 3477',
    city: 'São Paulo',
    state: 'SP',
    zipCode: '04538-133',
    coordinates: '-23.5868, -46.6821',
    description: 'Current vendor renewal expires in October; follow up in Q3.',
  },
  {
    firstName: 'Claire',
    lastName: 'Beaumont',
    company: 'Atelier Lumière',
    title: 'Managing Director',
    email: 'claire@atelierlumiere.fr',
    phone: '+33-1-42-68-55-12',
    website: 'https://atelierlumiere.fr',
    leadSource: LeadSource.ADVERTISEMENT,
    leadStatus: LeadStatus.NEW,
    industry: 'Retail',
    noOfEmployees: 48,
    annualRevenue: '3100000.00',
    rating: LeadRating.COLD,
    emailOptOut: false,
    country: 'France',
    street: '24 Rue du Faubourg Saint-Honoré',
    city: 'Paris',
    state: 'Île-de-France',
    zipCode: '75008',
    coordinates: '48.8698, 2.3189',
    description: 'Clicked LinkedIn campaign for boutique retail clienteling.',
  },
  {
    firstName: 'David',
    lastName: 'Kowalski',
    company: 'Apex Freight Tech',
    title: 'Head of Partnerships',
    email: null,
    phone: '+1-312-555-0166',
    website: 'https://apexfreight.io',
    leadSource: LeadSource.SEMINAR_PARTNER,
    leadStatus: LeadStatus.NOT_CONTACTED,
    industry: 'Logistics',
    noOfEmployees: 240,
    annualRevenue: '15800000.00',
    rating: LeadRating.WARM,
    emailOptOut: false,
    country: 'United States',
    street: '233 S Wacker Drive',
    city: 'Chicago',
    state: 'IL',
    zipCode: '60606',
    coordinates: '41.8789, -87.6359',
    description: 'Phone-only lead captured at partner seminar; needs email enrichment.',
  },
];

const EXTRA_COMPANIES = [
  ['Aurelia Health', 'Healthcare', 'United States', 'Boston', 'MA', 320, '21000000.00'],
  ['Cobalt Security', 'Technology', 'Canada', 'Toronto', 'ON', 140, '9800000.00'],
  ['Kestrel Aviation', 'Manufacturing', 'Germany', 'Munich', 'BY', 780, '63000000.00'],
  ['Meridian Retail Group', 'Retail', 'Australia', 'Sydney', 'NSW', 540, '41500000.00'],
  ['Opal Education Labs', 'Education', 'United Kingdom', 'Manchester', 'ENG', 82, '3900000.00'],
  ['Stratos Telecom', 'Telecommunications', 'Singapore', 'Singapore', 'SG', 610, '52000000.00'],
  ['Quarry Real Estate', 'Real Estate', 'United States', 'Austin', 'TX', 115, '14200000.00'],
  ['Boreal Consulting', 'Consulting', 'Canada', 'Vancouver', 'BC', 75, '7100000.00'],
  ['Vanguard Analytics', 'SaaS', 'United States', 'Seattle', 'WA', 210, '19400000.00'],
  ['Cinder Energy', 'Energy', 'Netherlands', 'Amsterdam', 'NH', 260, '24800000.00'],
  ['Lumen MedTech', 'Healthcare', 'Switzerland', 'Zurich', 'ZH', 175, '16900000.00'],
  ['Harbor Payments', 'Finance', 'Ireland', 'Dublin', 'D', 295, '33000000.00'],
  ['Trellis Commerce', 'Retail', 'United States', 'Denver', 'CO', 92, '5600000.00'],
  ['Redwood AI', 'Technology', 'United States', 'Palo Alto', 'CA', 58, '8400000.00'],
  ['Saffron Hospitality', 'Hospitality', 'Spain', 'Barcelona', 'CT', 410, '29000000.00'],
  ['Orchid BioLabs', 'Healthcare', 'South Korea', 'Seoul', 'SEO', 230, '18200000.00'],
  ['Ironclad Supply', 'Logistics', 'United States', 'Atlanta', 'GA', 350, '31500000.00'],
  ['Beacon Legal Tech', 'SaaS', 'United Kingdom', 'Bristol', 'ENG', 68, '4700000.00'],
  ['Atlas Robotics', 'Manufacturing', 'Germany', 'Berlin', 'BE', 190, '15300000.00'],
  ['Zephyr Mobility', 'Transportation', 'France', 'Lyon', 'ARA', 155, '11200000.00'],
  ['Crestline Media', 'Media', 'United States', 'Los Angeles', 'CA', 130, '10600000.00'],
  ['Summit Agritech', 'Agriculture', 'Australia', 'Melbourne', 'VIC', 88, '6400000.00'],
  ['Cascade Cloud', 'SaaS', 'United States', 'Portland', 'OR', 112, '9100000.00'],
  ['Pinnacle Capital', 'Finance', 'United States', 'Miami', 'FL', 205, '47000000.00'],
] as const;

const FIRST_NAMES = [
  'Nadia', 'Owen', 'Camila', 'Liam', 'Sora', 'Mateo', 'Freya', 'Noah',
  'Zara', 'Ethan', 'Amina', 'Julian', 'Chloe', 'Ravi', 'Tessa', 'Victor',
  'Mila', 'Caleb', 'Yuki', 'Samir', 'Nora', 'Gabriel', 'Anika', 'Leo',
];

const LAST_NAMES = [
  'Reyes', 'Bennett', 'Morales', 'Gallagher', 'Watanabe', 'Silva', 'Nyman', 'Brooks',
  'Al-Mansoor', 'Kim', 'Diallo', 'Weber', 'Tremblay', 'Patel', 'Keller', 'Novak',
  'Haddad', 'Foster', 'Sato', 'Choudhury', 'Olsen', 'Costa', 'Desai', 'Moretti',
];

const STATUS_CYCLE = [
  LeadStatus.NEW,
  LeadStatus.CONTACTED,
  LeadStatus.PRE_QUALIFIED,
  LeadStatus.ATTEMPTED_TO_CONTACT,
  LeadStatus.CONTACT_IN_FUTURE,
  LeadStatus.NOT_CONTACTED,
  LeadStatus.NOT_QUALIFIED,
  LeadStatus.LOST_LEAD,
];

const SOURCE_CYCLE = [
  LeadSource.WEBSITE,
  LeadSource.TRADE_SHOW,
  LeadSource.PARTNER,
  LeadSource.COLD_CALL,
  LeadSource.EMPLOYEE_REFERRAL,
  LeadSource.WEB_DOWNLOAD,
  LeadSource.ADVERTISEMENT,
  LeadSource.CHAT,
];

const RATING_CYCLE = [
  LeadRating.HOT,
  LeadRating.WARM,
  LeadRating.COLD,
  LeadRating.ACTIVE,
  LeadRating.ACQUIRED,
];

const CONTACT_DEPARTMENTS = [
  'Sales',
  'Operations',
  'Marketing',
  'Engineering',
  'Finance',
  'Customer Support',
];

const CONTACT_STATUS_CYCLE = [
  ContactStatus.ACTIVE,
  ContactStatus.LEAD,
  ContactStatus.ACTIVE,
  ContactStatus.INACTIVE,
];

const DEAL_STAGE_CYCLE = [
  DealStage.LEAD,
  DealStage.QUALIFIED,
  DealStage.PROPOSAL,
  DealStage.NEGOTIATION,
  DealStage.WON,
  DealStage.LOST,
];

const DEAL_TITLE_CYCLE = [
  'Platform rollout',
  'Annual renewal',
  'Expansion package',
  'Security review',
  'Multi-site deployment',
  'Pilot program',
];

const DEAL_DESCRIPTION_CYCLE = [
  'Multi-team rollout with onboarding support and quarterly business reviews.',
  'Renewal of the current workspace with an upgraded enterprise plan.',
  'Additional seats and modules for a growing regional team.',
  'Security and compliance review ahead of procurement sign-off.',
  'Deployment across multiple offices with data migration included.',
  'Time-boxed pilot focused on pipeline reporting and automation.',
];

const ACCOUNT_TYPE_CYCLE = [
  AccountType.CUSTOMER,
  AccountType.PROSPECT,
  AccountType.PARTNER,
  AccountType.RESELLER,
];

const ACTIVITY_STATUS_CYCLE = [
  ActivityStatus.NOT_STARTED,
  ActivityStatus.IN_PROGRESS,
  ActivityStatus.COMPLETED,
  ActivityStatus.WAITING,
];

const ACTIVITY_PRIORITY_CYCLE = [
  ActivityPriority.NORMAL,
  ActivityPriority.HIGH,
  ActivityPriority.LOW,
  ActivityPriority.URGENT,
];

const CAMPAIGN_TYPE_CYCLE = [
  CampaignType.EMAIL,
  CampaignType.WEBINAR,
  CampaignType.EVENT,
  CampaignType.SOCIAL,
  CampaignType.DIRECT_MAIL,
  CampaignType.TELEMARKETING,
];

const CAMPAIGN_STATUS_CYCLE = [
  CampaignStatus.PLANNED,
  CampaignStatus.IN_PROGRESS,
  CampaignStatus.COMPLETED,
  CampaignStatus.CANCELLED,
];

const CAMPAIGN_NAMES = [
  'Q1 Manufacturing Summit',
  'Spring Product Webinar',
  'Enterprise Security Roundtable',
  'Manufacturing Expo Follow-up',
  'Partner Enablement Series',
  'Customer Expansion Direct Mail',
];

const TASK_SUBJECTS = [
  'Follow up on proposal',
  'Send security whitepaper',
  'Schedule operations review',
  'Confirm procurement steps',
  'Prepare renewal quote',
  'Collect implementation requirements',
  'Check in after demo',
  'Review contract redlines',
];

const MEETING_SUBJECTS = [
  'Discovery call with operations',
  'Technical architecture review',
  'Contract negotiation session',
  'Quarterly business review',
  'Implementation kickoff',
  'Security and compliance walkthrough',
];

const CALL_SUBJECTS = [
  'Outbound initial qualification',
  'Follow-up on renewal terms',
  'Procurement checkpoint',
  'Technical questions follow-up',
  'Executive sponsor introduction',
  'Customer health check-in',
];

const CALL_RESULTS = [
  'Connected',
  'Left voicemail',
  'No answer',
  'Callback requested',
];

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

  const subscriptionStart = new Date();
  const subscriptionEnd = new Date(subscriptionStart);
  subscriptionEnd.setFullYear(subscriptionEnd.getFullYear() + 1);
  await prisma.billingSubscription.upsert({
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
      update: { name: spec.name, passwordHash: DEMO_PASSWORD_HASH },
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
  });
}

try {
  await main();
  console.log(`Demo password for seeded accounts: ${DEMO_PASSWORD}`);
} finally {
  await prisma.$disconnect();
  await pool.end();
}
