import type { CampaignStatus, CampaignType } from '../../generated/prisma/client.js';

export interface CreateCampaignDto {
  ownerId?: string | null;
  name: string;
  type?: CampaignType;
  status?: CampaignStatus;
  startDate?: string | null;
  endDate?: string | null;
  budget?: number | null;
  expectedRevenue?: number | null;
  description?: string | null;
}

export type UpdateCampaignDto = Partial<CreateCampaignDto>;
