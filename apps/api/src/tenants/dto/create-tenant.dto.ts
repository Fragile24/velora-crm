import type { TenantPlan } from '../../generated/prisma/client.js';

export interface CreateTenantDto {
  name: string;
  slug: string;
  plan?: TenantPlan;
  ownerEmail?: string;
  ownerName?: string;
}
