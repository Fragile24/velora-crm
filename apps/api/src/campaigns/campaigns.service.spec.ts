import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { CampaignsRepository } from './campaigns.repository.js';
import { CampaignsService } from './campaigns.service.js';

function makeCampaignRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'campaign_1',
    tenantId: 'tenant_1',
    ownerId: 'user_1',
    owner: { id: 'user_1', name: 'Maya Lin', email: 'maya@velora.io' },
    name: 'Q1 Manufacturing Summit',
    type: 'EVENT',
    status: 'IN_PROGRESS',
    startDate: new Date('2027-01-15T00:00:00.000Z'),
    endDate: new Date('2027-02-15T00:00:00.000Z'),
    budget: '25000.00',
    expectedRevenue: '180000.00',
    description: 'Regional manufacturing event campaign.',
    createdAt: new Date('2026-12-08T00:00:00.000Z'),
    updatedAt: new Date('2026-12-08T00:00:00.000Z'),
    ...overrides,
  };
}

describe('CampaignsService', () => {
  let repo: {
    findManyPaginated: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    massUpdate: ReturnType<typeof vi.fn>;
    massDelete: ReturnType<typeof vi.fn>;
    findForExport: ReturnType<typeof vi.fn>;
  };
  let service: CampaignsService;

  beforeEach(() => {
    repo = {
      findManyPaginated: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      massUpdate: vi.fn(),
      massDelete: vi.fn(),
      findForExport: vi.fn(),
    };
    service = new CampaignsService(repo as unknown as CampaignsRepository);
  });

  it('requires a Campaign Name', async () => {
    await expect(service.create({ name: '   ' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects invalid type/status, negative budgets, and bad dates', async () => {
    await expect(
      service.create({ name: 'Launch', type: 'INVALID' as never }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ name: 'Launch', status: 'INVALID' as never }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ name: 'Launch', budget: -1 }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ name: 'Launch', startDate: 'not-a-date' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({
        name: 'Launch',
        startDate: '2027-02-01',
        endDate: '2027-01-01',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns paginated campaigns with numeric money fields', async () => {
    repo.findManyPaginated.mockResolvedValue({
      items: [makeCampaignRow()],
      total: 9,
    });

    const result = await service.findAll({
      page: '2',
      pageSize: '5',
      sortBy: 'budget',
      sortOrder: 'desc',
      type: 'EVENT,WEBINAR',
    });

    expect(result.meta).toEqual({
      total: 9,
      page: 2,
      pageSize: 5,
      pageCount: 2,
    });
    expect(result.items[0].budget).toBe(25000);
    expect(result.items[0].expectedRevenue).toBe(180000);
  });

  it('throws NotFoundException when findOne misses', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('validates mass update fields and delegates cleanly', async () => {
    repo.massUpdate.mockResolvedValue({ updatedCount: 2 });

    const result = await service.massUpdate({
      ids: ['c1', 'c2'],
      field: 'status',
      value: 'COMPLETED',
    });

    expect(result).toEqual({ updatedCount: 2 });
    expect(repo.massUpdate).toHaveBeenCalledWith(
      { ids: ['c1', 'c2'] },
      { status: 'COMPLETED' },
      undefined,
    );

    await expect(
      service.massUpdate({
        ids: ['c1'],
        field: 'status',
        value: 'INVALID',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('exports CSV and JSON with requested columns', async () => {
    repo.findForExport.mockResolvedValue([makeCampaignRow()]);

    const csvExport = await service.exportCampaigns({
      ids: ['campaign_1'],
      format: 'csv',
      columns: ['name', 'type', 'status', 'budget'],
    });

    expect(csvExport.contentType).toContain('text/csv');
    expect(csvExport.content).toContain(
      'Campaign Name,Type,Status,Budget',
    );
    expect(csvExport.content).toContain(
      'Q1 Manufacturing Summit,EVENT,IN_PROGRESS,25000',
    );

    const jsonExport = await service.exportCampaigns({
      ids: ['campaign_1'],
      format: 'json',
      columns: ['name', 'expectedRevenue'],
    });
    expect(jsonExport.contentType).toContain('application/json');
    expect(JSON.parse(jsonExport.content)).toEqual([
      { name: 'Q1 Manufacturing Summit', expectedRevenue: 180000 },
    ]);
  });
});
