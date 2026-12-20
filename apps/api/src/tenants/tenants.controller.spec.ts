import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthService } from '../auth/auth.service.js';
import { TenantsController } from './tenants.controller.js';
import type { TenantsService } from './tenants.service.js';

function makeController(user: { id: string; email: string }) {
  const authService = {
    getSession: vi.fn().mockResolvedValue({ user }),
  };
  const tenantsService = {
    create: vi.fn().mockResolvedValue({ id: 'tenant_new', slug: 'acme' }),
    findAllActiveForUser: vi.fn().mockResolvedValue([]),
  };
  const controller = new TenantsController(
    tenantsService as unknown as TenantsService,
    authService as unknown as AuthService,
  );
  return { controller, tenantsService, authService };
}

const REQUEST = {
  headers: { 'x-session-token': 'test-token' },
} as unknown as Request;

describe('TenantsController', () => {
  const saved = process.env.PLATFORM_ADMIN_EMAILS;

  beforeEach(() => {
    process.env.PLATFORM_ADMIN_EMAILS = 'god@velora.test';
  });

  afterEach(() => {
    if (saved === undefined) delete process.env.PLATFORM_ADMIN_EMAILS;
    else process.env.PLATFORM_ADMIN_EMAILS = saved;
  });

  it('rejects organization creation for non-platform-admin members', async () => {
    const { controller, tenantsService } = makeController({
      id: 'user_1',
      email: 'owner@acme.test',
    });

    await expect(
      controller.create(
        { name: 'Acme', slug: 'acme' },
        REQUEST,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(tenantsService.create).not.toHaveBeenCalled();
  });

  it('allows a platform admin to create an organization', async () => {
    const { controller, tenantsService } = makeController({
      id: 'god_1',
      email: 'god@velora.test',
    });

    await expect(
      controller.create({ name: 'Acme', slug: 'acme' }, REQUEST),
    ).resolves.toEqual({ id: 'tenant_new', slug: 'acme' });
    expect(tenantsService.create).toHaveBeenCalledWith(
      { name: 'Acme', slug: 'acme' },
      { userId: 'god_1' },
    );
  });

  it('requires a signed-in session', async () => {
    const { controller } = makeController({
      id: 'user_1',
      email: 'owner@acme.test',
    });

    await expect(
      controller.create({ name: 'Acme', slug: 'acme' }, {
        headers: {},
      } as unknown as Request),
    ).rejects.toThrow(UnauthorizedException);
  });
});
