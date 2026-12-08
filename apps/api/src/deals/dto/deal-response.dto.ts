import type { Deal, DealStage } from '../../generated/prisma/client.js';

export interface DealResponseDto {
  id: string;
  tenantId: string;
  companyId: string | null;
  contactId: string | null;
  title: string;
  valueCents: number;
  currency: string;
  stage: DealStage;
  expectedCloseAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toDealResponse(deal: Deal): DealResponseDto {
  return {
    id: deal.id,
    tenantId: deal.tenantId,
    companyId: deal.companyId,
    contactId: deal.contactId,
    title: deal.title,
    valueCents: deal.valueCents,
    currency: deal.currency,
    stage: deal.stage,
    expectedCloseAt: deal.expectedCloseAt,
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };
}
