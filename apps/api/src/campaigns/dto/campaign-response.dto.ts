import type {
  Campaign,
  CampaignStatus,
  CampaignType,
  User,
} from '../../generated/prisma/client.js';

export interface CampaignOwnerDto {
  id: string;
  name: string;
  email: string;
}

export interface CampaignResponseDto {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: CampaignOwnerDto | null;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  startDate: Date | null;
  endDate: Date | null;
  budget: number | null;
  expectedRevenue: number | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type CampaignWithRelations = Campaign & {
  owner?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export function toCampaignResponse(
  campaign: CampaignWithRelations,
): CampaignResponseDto {
  return {
    id: campaign.id,
    tenantId: campaign.tenantId,
    ownerId: campaign.ownerId,
    owner: campaign.owner
      ? {
          id: campaign.owner.id,
          name: campaign.owner.name,
          email: campaign.owner.email,
        }
      : null,
    name: campaign.name,
    type: campaign.type,
    status: campaign.status,
    startDate: campaign.startDate,
    endDate: campaign.endDate,
    budget: campaign.budget !== null ? Number(campaign.budget) : null,
    expectedRevenue:
      campaign.expectedRevenue !== null
        ? Number(campaign.expectedRevenue)
        : null,
    description: campaign.description,
    createdAt: campaign.createdAt,
    updatedAt: campaign.updatedAt,
  };
}
