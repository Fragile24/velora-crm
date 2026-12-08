import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, UnauthorizedException } from '@nestjs/common';

export interface ActiveTenant {
  tenantId: string;
  slug: string;
  name: string;
}

interface TenantStore {
  tenant?: ActiveTenant;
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
}
