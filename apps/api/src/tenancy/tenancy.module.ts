import { Global, Module } from '@nestjs/common';
import { TenantContextMiddleware } from './tenant-context.middleware.js';
import { TenantContextService } from './tenant-context.service.js';
import { TenantGuard } from './tenant.guard.js';

@Global()
@Module({
  providers: [TenantContextService, TenantContextMiddleware, TenantGuard],
  exports: [TenantContextService, TenantContextMiddleware, TenantGuard],
})
export class TenancyModule {}
