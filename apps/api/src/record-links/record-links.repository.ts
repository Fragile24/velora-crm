import { Injectable, NotFoundException } from '@nestjs/common';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';

const CAMPAIGN_SELECT = {
  id: true,
  name: true,
  type: true,
  status: true,
  startDate: true,
  endDate: true,
  owner: { select: { name: true } },
} as const;

const DEAL_SELECT = {
  id: true,
  title: true,
  stage: true,
  valueCents: true,
  currency: true,
  expectedCloseAt: true,
  account: { select: { name: true } },
  contact: { select: { firstName: true, lastName: true } },
} as const;

const LEAD_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  company: true,
  email: true,
  leadStatus: true,
  avatarUrl: true,
} as const;

@Injectable()
export class RecordLinksRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findCampaignsForLead(leadId: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await this.ensureLead(tx, tenantId, leadId);
      const links = await tx.leadCampaignLink.findMany({
        where: { tenantId, leadId },
        select: { campaign: { select: CAMPAIGN_SELECT } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      return links.map((link) => link.campaign);
    });
  }

  findDealsForLead(leadId: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await this.ensureLead(tx, tenantId, leadId);
      const links = await tx.leadDealLink.findMany({
        where: { tenantId, leadId },
        select: { deal: { select: DEAL_SELECT } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      return links.map((link) => link.deal);
    });
  }

  findLeadsForCampaign(campaignId: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await this.ensureCampaign(tx, tenantId, campaignId);
      const links = await tx.leadCampaignLink.findMany({
        where: { tenantId, campaignId },
        select: { lead: { select: LEAD_SELECT } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      return links.map((link) => link.lead);
    });
  }

  findLeadsForDeal(dealId: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await this.ensureDeal(tx, tenantId, dealId);
      const links = await tx.leadDealLink.findMany({
        where: { tenantId, dealId },
        select: { lead: { select: LEAD_SELECT } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      return links.map((link) => link.lead);
    });
  }

  linkLeadCampaign(leadId: string, campaignId: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await this.ensureLead(tx, tenantId, leadId);
      await this.ensureCampaign(tx, tenantId, campaignId);

      await tx.leadCampaignLink.upsert({
        where: {
          tenantId_leadId_campaignId: { tenantId, leadId, campaignId },
        },
        create: { tenantId, leadId, campaignId },
        update: {},
      });
      return { linked: true };
    });
  }

  unlinkLeadCampaign(leadId: string, campaignId: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.leadCampaignLink.deleteMany({
        where: { tenantId, leadId, campaignId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Campaign is not linked to this lead');
      }
      return { unlinked: true };
    });
  }

  linkLeadDeal(leadId: string, dealId: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await this.ensureLead(tx, tenantId, leadId);
      await this.ensureDeal(tx, tenantId, dealId);

      await tx.leadDealLink.upsert({
        where: { tenantId_leadId_dealId: { tenantId, leadId, dealId } },
        create: { tenantId, leadId, dealId },
        update: {},
      });
      return { linked: true };
    });
  }

  unlinkLeadDeal(leadId: string, dealId: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.leadDealLink.deleteMany({
        where: { tenantId, leadId, dealId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Deal is not linked to this lead');
      }
      return { unlinked: true };
    });
  }

  private async ensureLead(
    tx: TenantTransactionClient,
    tenantId: string,
    leadId: string,
  ): Promise<void> {
    const lead = await tx.lead.findFirst({
      where: { id: leadId, tenantId },
      select: { id: true },
    });
    if (!lead) throw new NotFoundException('Lead not found');
  }

  private async ensureCampaign(
    tx: TenantTransactionClient,
    tenantId: string,
    campaignId: string,
  ): Promise<void> {
    const campaign = await tx.campaign.findFirst({
      where: { id: campaignId, tenantId },
      select: { id: true },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
  }

  private async ensureDeal(
    tx: TenantTransactionClient,
    tenantId: string,
    dealId: string,
  ): Promise<void> {
    const deal = await tx.deal.findFirst({
      where: { id: dealId, tenantId },
      select: { id: true },
    });
    if (!deal) throw new NotFoundException('Deal not found');
  }
}
