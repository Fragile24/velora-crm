import type { DealStage } from '../../generated/prisma/client.js';

export interface CreateDealDto {
  title: string;
  valueCents?: number;
  currency?: string;
  stage?: DealStage;
  expectedCloseAt?: string;
  companyId?: string;
  contactId?: string;
}
