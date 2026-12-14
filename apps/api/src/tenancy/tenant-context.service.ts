import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type {
  MemberRole,
  MemberStatus,
  TenantPlan,
} from '../generated/prisma/client.js';
import type { Permission } from '../rbac/permissions.constants.js';

export interface ActiveTenant {
  tenantId: string;
  slug: string;
  name: string;
  plan: TenantPlan;
}

export interface ActiveActor {
  userId: string;
  memberId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  preferredLocale: string | null;
  baseRole: MemberRole;
  status: MemberStatus;
  organizationRoleId: string | null;
  roleName: string;
  roleSlug: string;
  isSystemRole: boolean;
  permissions: readonly Permission[];
  sessionId?: string;
}

interface TenantStore {
  tenant?: ActiveTenant;
  actor?: ActiveActor;
}

@Injectable()
export class TenantContextService {
  private readonly storage = new AsyncLocalStorage<TenantStore>();

  runWithScope<T>(fn: () => T): T {
    return this.storage.run({}, fn);
  }

  runWithTenant<T>(tenant: ActiveTenant, fn: () => T): T {
    return this.storage.run({ tenant }, fn);
  }

  set(tenant: ActiveTenant): void {
    const store = this.storage.getStore();
    if (store) {
      store.tenant = tenant;
      return;
    }
    this.storage.enterWith({ tenant });
  }

  get(): ActiveTenant | undefined {
    return this.storage.getStore()?.tenant;
  }

  getOrThrow(): ActiveTenant {
    const tenant = this.get();
    if (!tenant) {
      throw new UnauthorizedException('Tenant context is not initialized');
    }
    return tenant;
  }

  setActor(actor: ActiveActor): void {
    const store = this.storage.getStore();
    if (store) {
      store.actor = actor;
      return;
    }
    this.storage.enterWith({ actor });
  }

  getActor(): ActiveActor | undefined {
    return this.storage.getStore()?.actor;
  }

  getActorOrThrow(): ActiveActor {
    const actor = this.getActor();
    if (!actor) {
      throw new UnauthorizedException('Actor context is not initialized');
    }
    return actor;
  }
}
