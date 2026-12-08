import type {
  CampaignStatus,
  CampaignType,
  DealStage,
  LeadStatus,
} from '../../generated/prisma/client.js';

export interface LinkedCampaignDto {
  id: string;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  startDate: Date | null;
  endDate: Date | null;
  ownerName: string | null;
}

export interface LinkedDealDto {
  id: string;
  title: string;
  stage: DealStage;
  value: number;
  currency: string;
  expectedCloseAt: Date | null;
  accountName: string | null;
  contactName: string | null;
}

export interface LinkedLeadDto {
  id: string;
  fullName: string;
  company: string;
  email: string | null;
  leadStatus: LeadStatus;
  avatarUrl: string | null;
}
