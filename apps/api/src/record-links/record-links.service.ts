import { BadRequestException, Injectable } from '@nestjs/common';
import { storedToMajor } from '../common/money.js';
import type {
  LinkCampaignToLeadDto,
  LinkDealToLeadDto,
  LinkLeadToCampaignDto,
  LinkLeadToDealDto,
} from './dto/link-record.dto.js';
import type {
  LinkedCampaignDto,
  LinkedDealDto,
  LinkedLeadDto,
} from './dto/link-response.dto.js';
import { RecordLinksRepository } from './record-links.repository.js';

const RECORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

type CampaignRow = Awaited<
  ReturnType<RecordLinksRepository['findCampaignsForLead']>
>[number];
type DealRow = Awaited<
  ReturnType<RecordLinksRepository['findDealsForLead']>
>[number];
type LeadRow = Awaited<
  ReturnType<RecordLinksRepository['findLeadsForCampaign']>
>[number];

function toLinkedCampaign(row: CampaignRow): LinkedCampaignDto {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    status: row.status,
    startDate: row.startDate,
    endDate: row.endDate,
    ownerName: row.owner?.name ?? null,
  };
}

function toLinkedDeal(row: DealRow): LinkedDealDto {
  const contactName = [row.contact?.firstName, row.contact?.lastName]
    .filter((part) => Boolean(part))
    .join(' ');

  return {
    id: row.id,
    title: row.title,
    stage: row.stage,
    value: storedToMajor(row.valueCents, row.currency),
    currency: row.currency,
    expectedCloseAt: row.expectedCloseAt,
    accountName: row.account?.name ?? null,
    contactName: contactName || null,
  };
}

function toLinkedLead(row: LeadRow): LinkedLeadDto {
  return {
    id: row.id,
    fullName:
      [row.firstName, row.lastName].filter((part) => Boolean(part)).join(' ') ||
      'Unnamed lead',
    company: row.company,
    email: row.email,
    leadStatus: row.leadStatus,
    avatarUrl: row.avatarUrl,
  };
}

@Injectable()
export class RecordLinksService {
  constructor(private readonly recordLinksRepository: RecordLinksRepository) {}

  async campaignsForLead(leadId: string): Promise<LinkedCampaignDto[]> {
    const rows = await this.recordLinksRepository.findCampaignsForLead(leadId);
    return rows.map(toLinkedCampaign);
  }

  async dealsForLead(leadId: string): Promise<LinkedDealDto[]> {
    const rows = await this.recordLinksRepository.findDealsForLead(leadId);
    return rows.map(toLinkedDeal);
  }

  async leadsForCampaign(campaignId: string): Promise<LinkedLeadDto[]> {
    const rows =
      await this.recordLinksRepository.findLeadsForCampaign(campaignId);
    return rows.map(toLinkedLead);
  }

  async leadsForDeal(dealId: string): Promise<LinkedLeadDto[]> {
    const rows = await this.recordLinksRepository.findLeadsForDeal(dealId);
    return rows.map(toLinkedLead);
  }

  async linkCampaignToLead(leadId: string, input: LinkCampaignToLeadDto) {
    return this.recordLinksRepository.linkLeadCampaign(
      leadId,
      this.parseId(input?.campaignId, 'campaignId'),
    );
  }

  unlinkCampaignFromLead(leadId: string, campaignId: string) {
    return this.recordLinksRepository.unlinkLeadCampaign(leadId, campaignId);
  }

  async linkDealToLead(leadId: string, input: LinkDealToLeadDto) {
    return this.recordLinksRepository.linkLeadDeal(
      leadId,
      this.parseId(input?.dealId, 'dealId'),
    );
  }

  unlinkDealFromLead(leadId: string, dealId: string) {
    return this.recordLinksRepository.unlinkLeadDeal(leadId, dealId);
  }

  async linkLeadToCampaign(campaignId: string, input: LinkLeadToCampaignDto) {
    return this.recordLinksRepository.linkLeadCampaign(
      this.parseId(input?.leadId, 'leadId'),
      campaignId,
    );
  }

  unlinkLeadFromCampaign(campaignId: string, leadId: string) {
    return this.recordLinksRepository.unlinkLeadCampaign(leadId, campaignId);
  }

  async linkLeadToDeal(dealId: string, input: LinkLeadToDealDto) {
    return this.recordLinksRepository.linkLeadDeal(
      this.parseId(input?.leadId, 'leadId'),
      dealId,
    );
  }

  unlinkLeadFromDeal(dealId: string, leadId: string) {
    return this.recordLinksRepository.unlinkLeadDeal(leadId, dealId);
  }

  private parseId(value: unknown, fieldName: string): string {
    if (typeof value !== 'string' || !RECORD_ID_PATTERN.test(value.trim())) {
      throw new BadRequestException(`${fieldName} must be a valid identifier`);
    }
    return value.trim();
  }
}
