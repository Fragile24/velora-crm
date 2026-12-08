import type { DealStage } from '../../generated/prisma/client.js';

export interface UpdateDealDto {
  title?: string;
  valueCents?: number;
  currency?: string;
  stage?: DealStage;
  expectedCloseAt?: string | null;
  companyId?: string | null;
  contactId?: string | null;
}
