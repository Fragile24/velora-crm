import type { TenantPlan, TenantStatus } from '../../generated/prisma/client.js';

export interface UpdateOrganizationSettingsDto {
  name?: string;
  plan?: TenantPlan;
  defaultLocale?: string;
  timezone?: string;
  defaultCurrency?: string;
  dateFormat?: string;
  timeFormat?: string;
  weekStartsOn?: number;
  fiscalYearStartMonth?: number;
  website?: string | null;
  phone?: string | null;
  industry?: string | null;
  description?: string | null;
}

export interface UpdateUserPreferencesDto {
  preferredLocale: string | null;
}

export interface OrganizationSettingsResponseDto {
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
  stats: {
    activeMembers: number;
    suspendedMembers: number;
    pendingInvitations: number;
    customRoles: number;
  };
  createdAt: Date;
  updatedAt: Date;
}
