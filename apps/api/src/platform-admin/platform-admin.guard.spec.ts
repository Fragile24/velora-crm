import {
  type ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import type { SessionService } from '../auth/session.service.js';
import { PlatformAdminGuard } from './platform-admin.guard.js';

function makeContext(headers: Record<string, string | undefined> = {}) {
  const request: Record<string, unknown> = { headers };
  return {
    request,
    context: {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext,
  };
}

describe('PlatformAdminGuard', () => {
  const originalEnv = process.env.PLATFORM_ADMIN_EMAILS;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.PLATFORM_ADMIN_EMAILS;
    } else {
      process.env.PLATFORM_ADMIN_EMAILS = originalEnv;
    }
  });

  it('rejects requests without a session cookie', async () => {
    process.env.PLATFORM_ADMIN_EMAILS = 'admin@velora.io';
    const sessionService = {
      resolveToken: vi.fn(),
    } as unknown as SessionService;
    const guard = new PlatformAdminGuard(sessionService);

    const { context } = makeContext({});
    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('fails closed when PLATFORM_ADMIN_EMAILS is empty', async () => {
    delete process.env.PLATFORM_ADMIN_EMAILS;
    const sessionService = {
      resolveToken: vi.fn().mockResolvedValue({
        session: { id: 'sess_1' },
        user: { id: 'u1', email: 'maya@velora.io', name: 'Maya' },
      }),
    } as unknown as SessionService;
    const guard = new PlatformAdminGuard(sessionService);

    const { context } = makeContext({ cookie: 'velora_session=token_abc' });
    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects authenticated users not listed in PLATFORM_ADMIN_EMAILS', async () => {
    process.env.PLATFORM_ADMIN_EMAILS = 'founder@velora.io';
    const sessionService = {
      resolveToken: vi.fn().mockResolvedValue({
        session: { id: 'sess_1' },
        user: { id: 'u2', email: 'tenant-owner@acme.com', name: 'Owner' },
      }),
    } as unknown as SessionService;
    const guard = new PlatformAdminGuard(sessionService);

    const { context } = makeContext({ cookie: 'velora_session=token_abc' });
    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows allowlisted platform admins case-insensitively and attaches user', async () => {
    process.env.PLATFORM_ADMIN_EMAILS = 'Founder@Velora.io, ops@velora.io';
    const adminUser = {
      id: 'u_admin',
      email: 'founder@velora.io',
      name: 'Founder',
    };
    const sessionService = {
      resolveToken: vi.fn().mockResolvedValue({
        session: { id: 'sess_admin' },
        user: adminUser,
      }),
    } as unknown as SessionService;
    const guard = new PlatformAdminGuard(sessionService);

    const { context, request } = makeContext({
      cookie: 'velora_session=valid_token',
    });
    const allowed = await guard.canActivate(context);

    expect(allowed).toBe(true);
    expect(request.platformAdmin).toEqual(adminUser);
    expect(request.platformAdminSessionId).toBe('sess_admin');
  });
});
