import { BadRequestException } from '@nestjs/common';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { OrganizationRepository } from './organization.repository.js';
import { OrganizationSettingsService } from './organization-settings.service.js';

const ACTOR: ActiveActor = {
  userId: 'u_owner',
  memberId: 'm_owner',
  email: 'maya@velora.io',
  name: 'Maya Lin',
  avatarUrl: null,
  preferredLocale: null,
  baseRole: 'OWNER',
  status: 'ACTIVE',
  organizationRoleId: 'r_owner',
  roleName: 'Owner',
  roleSlug: 'owner',
  isSystemRole: true,
  permissions: [],
};

describe('OrganizationSettingsService', () => {
  let repo: {
    getOrganizationWithStats: ReturnType<typeof vi.fn>;
    updateTenantSettings: ReturnType<typeof vi.fn>;
    updateUserPreferredLocale: ReturnType<typeof vi.fn>;
  };
  let service: OrganizationSettingsService;

  beforeEach(() => {
    repo = {
      getOrganizationWithStats: vi.fn().mockResolvedValue({
        tenant: {
          id: 't_1',
          name: 'Velora HQ',
          slug: 'velora',
          plan: 'PRO',
          status: 'ACTIVE',
          defaultLocale: 'vi',
          timezone: 'Asia/Ho_Chi_Minh',
          defaultCurrency: 'VND',
          dateFormat: 'DD/MM/YYYY',
          timeFormat: '24h',
          weekStartsOn: 1,
          fiscalYearStartMonth: 1,
          website: null,
          phone: null,
          industry: 'SaaS',
          description: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        stats: {
          activeMembers: 4,
          suspendedMembers: 0,
          pendingInvitations: 2,
          customRoles: 1,
        },
      }),
      updateTenantSettings: vi.fn().mockResolvedValue({}),
      updateUserPreferredLocale: vi.fn(async (id, preferredLocale) => ({
        id,
        preferredLocale,
      })),
    };
    service = new OrganizationSettingsService(
      repo as unknown as OrganizationRepository,
    );
  });

  it('rejects unsupported language locale codes', async () => {
    await expect(
      service.updateSettings('t_1', { defaultLocale: 'xx' }, ACTOR),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects invalid IANA timezones', async () => {
    await expect(
      service.updateSettings('t_1', { timezone: 'Mars/Olympus' }, ACTOR),
    ).rejects.toThrow(BadRequestException);
  });

  it('updates organization language, timezone, and currency with audit metadata', async () => {
    const result = await service.updateSettings(
      't_1',
      {
        defaultLocale: 'vi',
        timezone: 'Asia/Ho_Chi_Minh',
        defaultCurrency: 'VND',
        dateFormat: 'DD/MM/YYYY',
      },
      ACTOR,
    );

    expect(repo.updateTenantSettings).toHaveBeenCalledTimes(1);
    expect(result.defaultLocale).toBe('vi');
    expect(result.defaultCurrency).toBe('VND');
  });

  it('allows setting or clearing personal language preference', async () => {
    await expect(
      service.updateMyPreferences(ACTOR, { preferredLocale: 'vi' }),
    ).resolves.toEqual({ userId: 'u_owner', preferredLocale: 'vi' });

    await expect(
      service.updateMyPreferences(ACTOR, { preferredLocale: null }),
    ).resolves.toEqual({ userId: 'u_owner', preferredLocale: null });

    await expect(
      service.updateMyPreferences(ACTOR, { preferredLocale: 'ja' }),
    ).rejects.toThrow(BadRequestException);
  });
});
