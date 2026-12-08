import type {
  CampaignStatus,
  CampaignType,
} from "@/features/campaigns/campaigns.types";
import type { DealStage } from "@/features/deals/deals.types";
import type { LeadStatus } from "@/features/leads/leads.types";

export interface LinkedCampaign {
  id: string;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  startDate: string | null;
  endDate: string | null;
  ownerName: string | null;
}

export interface LinkedDeal {
  id: string;
  title: string;
  stage: DealStage;
  value: number;
  currency: string;
  expectedCloseAt: string | null;
  accountName: string | null;
  contactName: string | null;
}

export interface LinkedLead {
  id: string;
  fullName: string;
  company: string;
  email: string | null;
  leadStatus: LeadStatus;
  avatarUrl: string | null;
}

export interface RecordLinkOption {
  id: string;
  label: string;
  description?: string;
}
