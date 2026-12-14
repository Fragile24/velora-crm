import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import type { TenantPlan } from '../generated/prisma/client.js';
import type { TenantAwareRequest } from '../tenancy/current-tenant.decorator.js';
import { PUBLIC_TENANT_KEY } from '../tenancy/public-tenant.decorator.js';
import { PlanFeatureGuard } from './plan-feature.guard.js';
import { REQUIRED_PLAN_FEATURES_KEY } from './require-plan-feature.decorator.js';

function createContext(plan: TenantPlan): ExecutionContext {
  const request = {
    tenant: { tenantId: 't_1', slug: 'acme', name: 'Acme', plan },
  } as TenantAwareRequest;
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('PlanFeatureGuard', () => {
  it('allows routes without @RequirePlanFeature metadata', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    vi.spyOn(reflector, 'getAllAndMerge').mockReturnValue([]);
    const guard = new PlanFeatureGuard(reflector);

    expect(guard.canActivate(createContext('FREE'))).toBe(true);
  });

  it('allows @PublicTenant routes without checking plan features', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) =>
      key === PUBLIC_TENANT_KEY ? true : false,
    );
    const guard = new PlanFeatureGuard(reflector);

    expect(guard.canActivate(createContext('FREE'))).toBe(true);
  });

  it('blocks Starter workspaces from Growth features with PLAN_UPGRADE_REQUIRED', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    vi.spyOn(reflector, 'getAllAndMerge').mockImplementation((key) =>
      key === REQUIRED_PLAN_FEATURES_KEY ? ['dataExport'] : [],
    );
    const guard = new PlanFeatureGuard(reflector);

    try {
      guard.canActivate(createContext('FREE'));
      expect.unreachable('Expected ForbiddenException');
    } catch (error) {
      expect(error).toBeInstanceOf(ForbiddenException);
      const response = (error as ForbiddenException).getResponse() as Record<
        string,
        unknown
      >;
      expect(response.code).toBe('PLAN_UPGRADE_REQUIRED');
      expect(response.requiredPlan).toBe('PRO');
      expect(response.message).toContain('Growth');
    }
  });

  it('blocks Growth workspaces from Scale features like auditLogs', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    vi.spyOn(reflector, 'getAllAndMerge').mockImplementation((key) =>
      key === REQUIRED_PLAN_FEATURES_KEY ? ['auditLogs'] : [],
    );
    const guard = new PlanFeatureGuard(reflector);

    expect(() => guard.canActivate(createContext('PRO'))).toThrow(
      ForbiddenException,
    );
    expect(guard.canActivate(createContext('ENTERPRISE'))).toBe(true);
  });
});
