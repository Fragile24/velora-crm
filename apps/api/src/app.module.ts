import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { ActivitiesModule } from './activities/activities.module.js';
import { CompaniesModule } from './companies/companies.module.js';
import { ContactsModule } from './contacts/contacts.module.js';
import { DatabaseModule } from './database/database.module.js';
import { DealsModule } from './deals/deals.module.js';
import { HealthModule } from './health/health.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { TenancyModule } from './tenancy/tenancy.module.js';
import { TenantContextMiddleware } from './tenancy/tenant-context.middleware.js';
import { TenantGuard } from './tenancy/tenant.guard.js';
import { TenantsModule } from './tenants/tenants.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'velora-crm-api',
    }),
    DatabaseModule,
    TenancyModule,
    HealthModule,
    TenantsModule,
    LeadsModule,
    CompaniesModule,
    ContactsModule,
    DealsModule,
    ActivitiesModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useExisting: TenantGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantContextMiddleware).forRoutes('{*path}');
  }
}
