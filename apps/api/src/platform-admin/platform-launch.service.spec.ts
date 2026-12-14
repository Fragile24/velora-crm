import { BadRequestException } from '@nestjs/common';
import type { AuthUserDto } from '../auth/dto/auth.dto.js';
import type { PrismaService } from '../database/prisma.service.js';
import {
  PlatformLaunchService,
  SITE_RELEASE_SETTING_KEY,
} from './platform-launch.service.js';

const ADMIN: AuthUserDto = {
  id: 'admin_1',
  name: 'Founder',
  email: 'founder@velora.io',
  avatarUrl: null,
  preferredLocale: 'en',
  onboardingCompletedAt: new Date(),
  isPlatformAdmin: true,
};

describe('PlatformLaunchService', () => {
  const originalSiteReleased = process.env.SITE_RELEASED;

  afterEach(() => {
    if (originalSiteReleased === undefined) {
      delete process.env.SITE_RELEASED;
    } else {
      process.env.SITE_RELEASED = originalSiteReleased;
    }
  });

  it('defaults to Coming Soon (isReleased = false) when no DB row or env var exists', async () => {
    delete process.env.SITE_RELEASED;
    const findUnique = vi.fn().mockResolvedValue(null);
    const prisma = {
      platformSetting: { findUnique, upsert: vi.fn() },
    } as unknown as PrismaService;

    const service = new PlatformLaunchService(prisma);
    const status = await service.getPublicStatus();

    expect(status.isReleased).toBe(false);
    expect(status.titleEn).toContain('coming soon');
    expect('updatedByEmail' in status).toBe(false);
  });

  it('respects SITE_RELEASED=true when no DB row exists', async () => {
    process.env.SITE_RELEASED = 'true';
    const prisma = {
      platformSetting: {
        findUnique: vi.fn().mockResolvedValue(null),
        upsert: vi.fn(),
      },
    } as unknown as PrismaService;

    const service = new PlatformLaunchService(prisma);
    expect(await service.isSiteReleased()).toBe(true);
  });

  it('persists release toggle and immediately updates cached status', async () => {
    delete process.env.SITE_RELEASED;
    const findUnique = vi.fn().mockResolvedValue(null);
    const upsert = vi.fn(async ({ create }: { create: { value: unknown } }) => ({
      key: SITE_RELEASE_SETTING_KEY,
      value: create.value,
      updatedById: ADMIN.id,
      updatedByMail: ADMIN.email,
      updatedAt: new Date('2026-12-10T04:00:00.000Z'),
    }));
    const prisma = {
      platformSetting: { findUnique, upsert },
    } as unknown as PrismaService;

    const service = new PlatformLaunchService(prisma);
    expect(await service.isSiteReleased()).toBe(false);

    const updated = await service.updateStatus(
      {
        isReleased: true,
        titleEn: 'Velora CRM is live',
        launchDate: '2027-01-15T00:00:00.000Z',
      },
      ADMIN,
    );

    expect(upsert).toHaveBeenCalledOnce();
    expect(updated.isReleased).toBe(true);
    expect(updated.updatedByEmail).toBe(ADMIN.email);
    expect(await service.isSiteReleased()).toBe(true);
  });

  it('falls back to in-memory state when platform_settings table is not migrated yet (P2021)', async () => {
    delete process.env.SITE_RELEASED;
    const p2021 = Object.assign(new Error('Table missing'), { code: 'P2021' });
    const prisma = {
      platformSetting: {
        findUnique: vi.fn().mockRejectedValue(p2021),
        upsert: vi.fn().mockRejectedValue(p2021),
      },
    } as unknown as PrismaService;

    const service = new PlatformLaunchService(prisma);
    expect(await service.isSiteReleased()).toBe(false);

    const flipped = await service.updateStatus({ isReleased: true }, ADMIN);
    expect(flipped.isReleased).toBe(true);
    expect(flipped.persisted).toBe(false);
    expect(await service.isSiteReleased()).toBe(true);
  });

  it('rejects invalid launch dates or empty headlines', async () => {
    const prisma = {
      platformSetting: {
        findUnique: vi.fn().mockResolvedValue(null),
        upsert: vi.fn(),
      },
    } as unknown as PrismaService;
    const service = new PlatformLaunchService(prisma);

    await expect(
      service.updateStatus({ launchDate: 'not-a-date' }, ADMIN),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.updateStatus({ titleEn: '   ' }, ADMIN),
    ).rejects.toThrow(BadRequestException);
  });
});
