import type { DealStage } from '../../generated/prisma/client.js';

export interface CreateDealDto {
  ownerId?: string | null;
  companyId?: string | null;
  contactId?: string | null;
  title: string;
  valueCents?: number;
  currency?: string;
  stage?: DealStage;
  expectedCloseAt?: string | null;
  description?: string | null;
}

export type UpdateDealDto = Partial<CreateDealDto>;
