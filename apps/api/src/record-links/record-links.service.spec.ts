import { BadRequestException } from '@nestjs/common';
import type { RecordLinksRepository } from './record-links.repository.js';
import { RecordLinksService } from './record-links.service.js';

describe('RecordLinksService', () => {
  let repo: {
    findCampaignsForLead: ReturnType<typeof vi.fn>;
    findDealsForLead: ReturnType<typeof vi.fn>;
    findLeadsForCampaign: ReturnType<typeof vi.fn>;
    findLeadsForDeal: ReturnType<typeof vi.fn>;
    linkLeadCampaign: ReturnType<typeof vi.fn>;
    unlinkLeadCampaign: ReturnType<typeof vi.fn>;
    linkLeadDeal: ReturnType<typeof vi.fn>;
    unlinkLeadDeal: ReturnType<typeof vi.fn>;
  };
  let service: RecordLinksService;

  beforeEach(() => {
    repo = {
      findCampaignsForLead: vi.fn(),
      findDealsForLead: vi.fn(),
      findLeadsForCampaign: vi.fn(),
      findLeadsForDeal: vi.fn(),
      linkLeadCampaign: vi.fn(),
      unlinkLeadCampaign: vi.fn(),
      linkLeadDeal: vi.fn(),
      unlinkLeadDeal: vi.fn(),
    };
    service = new RecordLinksService(repo as unknown as RecordLinksRepository);
  });

  it('maps linked campaigns for a lead', async () => {
    repo.findCampaignsForLead.mockResolvedValue([
      {
        id: 'campaign_1',
        name: 'Q1 Summit',
        type: 'EVENT',
        status: 'PLANNED',
        startDate: new Date('2026-01-15T00:00:00.000Z'),
        endDate: null,
        owner: { name: 'Maya Lin' },
      },
    ]);

    const result = await service.campaignsForLead('lead_1');
    expect(result[0]).toMatchObject({
      id: 'campaign_1',
      name: 'Q1 Summit',
      ownerName: 'Maya Lin',
    });
  });

  it('maps linked deals for a lead including value and contact name', async () => {
    repo.findDealsForLead.mockResolvedValue([
      {
        id: 'deal_1',
        title: 'Platform rollout',
        stage: 'PROPOSAL',
        valueCents: 250_000,
        currency: 'USD',
        expectedCloseAt: null,
        account: { name: 'Northstar Robotics' },
        contact: { firstName: 'Elena', lastName: 'Vance' },
      },
    ]);

    const result = await service.dealsForLead('lead_1');
    expect(result[0]).toMatchObject({
      title: 'Platform rollout',
      value: 2_500,
      accountName: 'Northstar Robotics',
      contactName: 'Elena Vance',
    });
  });

  it('maps linked leads with a computed full name', async () => {
    repo.findLeadsForCampaign.mockResolvedValue([
      {
        id: 'lead_1',
        firstName: 'Elena',
        lastName: 'Vance',
        company: 'Northstar Robotics',
        email: 'elena@northstar.io',
        leadStatus: 'NEW',
        avatarUrl: null,
      },
    ]);

    const result = await service.leadsForCampaign('campaign_1');
    expect(result[0]).toMatchObject({
      fullName: 'Elena Vance',
      company: 'Northstar Robotics',
    });
  });

  it('validates IDs before linking or unlinking', async () => {
    await expect(service.linkCampaignToLead('lead_1', {})).rejects.toThrow(
      BadRequestException,
    );

    await expect(
      service.linkDealToLead('lead_1', { dealId: 'bad deal id' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('delegates link and unlink calls to the repository', async () => {
    repo.linkLeadCampaign.mockResolvedValue({ linked: true });
    repo.unlinkLeadCampaign.mockResolvedValue({ unlinked: true });
    repo.linkLeadDeal.mockResolvedValue({ linked: true });
    repo.unlinkLeadDeal.mockResolvedValue({ unlinked: true });

    await expect(
      service.linkCampaignToLead('lead_1', { campaignId: 'campaign_1' }),
    ).resolves.toEqual({ linked: true });
    await expect(
      service.unlinkCampaignFromLead('lead_1', 'campaign_1'),
    ).resolves.toEqual({ unlinked: true });
    await expect(
      service.linkDealToLead('lead_1', { dealId: 'deal_1' }),
    ).resolves.toEqual({ linked: true });
    await expect(
      service.unlinkDealFromLead('lead_1', 'deal_1'),
    ).resolves.toEqual({ unlinked: true });

    expect(repo.linkLeadCampaign).toHaveBeenCalledWith('lead_1', 'campaign_1');
    expect(repo.unlinkLeadCampaign).toHaveBeenCalledWith(
      'lead_1',
      'campaign_1',
    );
    expect(repo.linkLeadDeal).toHaveBeenCalledWith('lead_1', 'deal_1');
    expect(repo.unlinkLeadDeal).toHaveBeenCalledWith('lead_1', 'deal_1');
  });
});
