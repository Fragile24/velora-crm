import type { TenantPlan } from '../../generated/prisma/client.js';

export interface CreateTenantDto {
  name: string;
  slug: string;
  plan?: TenantPlan;
  ownerEmail?: string;
  ownerName?: string;
  defaultLocale?: string;
  timezone?: string;
  defaultCurrency?: string;
  industry?: string;
  website?: string;
}
