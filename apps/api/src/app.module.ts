import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { ActivitiesModule } from './activities/activities.module.js';
import { AccountsModule } from './accounts/accounts.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BillingModule } from './billing/billing.module.js';
import { PlanFeatureGuard } from './billing/plan-feature.guard.js';
import { CampaignsModule } from './campaigns/campaigns.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ContactsModule } from './contacts/contacts.module.js';
import { DatabaseModule } from './database/database.module.js';
import { DealsModule } from './deals/deals.module.js';
import { DocumentsModule } from './documents/documents.module.js';
import { HealthModule } from './health/health.module.js';
import { HistoryModule } from './history/history.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { MailModule } from './mail/mail.module.js';
import { NotesModule } from './notes/notes.module.js';
import { OrganizationModule } from './organization/organization.module.js';
import { PlatformAdminModule } from './platform-admin/platform-admin.module.js';
import { PlatformLaunchModule } from './platform-admin/platform-launch.module.js';
import { PermissionsGuard } from './rbac/permissions.guard.js';
import { RbacModule } from './rbac/rbac.module.js';
import { SupportModule } from './support/support.module.js';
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
    MailModule,
    TenancyModule,
    AuthModule,
    RbacModule,
    HealthModule,
    HistoryModule,
    TenantsModule,
    OrganizationModule,
    PlatformLaunchModule,
    PlatformAdminModule,
    BillingModule,
    LeadsModule,
    AccountsModule,
    ContactsModule,
    DealsModule,
    ActivitiesModule,
    CampaignsModule,
    NotesModule,
    DocumentsModule,
    AnalyticsModule,
    SupportModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_GUARD,
      useExisting: TenantGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: PermissionsGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: PlanFeatureGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantContextMiddleware).forRoutes('{*path}');
  }
}
