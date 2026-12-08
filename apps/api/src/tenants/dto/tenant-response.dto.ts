import type {
  Tenant,
  TenantPlan,
  TenantStatus,
} from '../../generated/prisma/client.js';

export interface TenantResponseDto {
  id: string;
  name: string;
  slug: string;
  plan: TenantPlan;
  status: TenantStatus;
  defaultLocale: string;
  timezone: string;
  defaultCurrency: string;
  dateFormat: string;
  timeFormat: string;
  weekStartsOn: number;
  fiscalYearStartMonth: number;
  website: string | null;
  phone: string | null;
  industry: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toTenantResponse(tenant: Tenant): TenantResponseDto {
  return {
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug,
    plan: tenant.plan,
    status: tenant.status,
    defaultLocale: tenant.defaultLocale,
    timezone: tenant.timezone,
    defaultCurrency: tenant.defaultCurrency,
    dateFormat: tenant.dateFormat,
    timeFormat: tenant.timeFormat,
    weekStartsOn: tenant.weekStartsOn,
    fiscalYearStartMonth: tenant.fiscalYearStartMonth,
    website: tenant.website,
    phone: tenant.phone,
    industry: tenant.industry,
    description: tenant.description,
    createdAt: tenant.createdAt,
    updatedAt: tenant.updatedAt,
  };
}
