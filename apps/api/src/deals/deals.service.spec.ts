import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DealsRepository } from './deals.repository.js';
import { DealsService } from './deals.service.js';

function makeDealRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'deal_1',
    tenantId: 'tenant_1',
    ownerId: 'user_1',
    owner: { id: 'user_1', name: 'Maya Lin', email: 'maya@velora.io' },
    companyId: 'company_1',
    company: { id: 'company_1', name: 'Northstar Robotics' },
    contactId: 'contact_1',
    contact: {
      id: 'contact_1',
      firstName: 'Elena',
      lastName: 'Vance',
      email: 'elena@northstar.io',
    },
    title: 'Northstar multi-site rollout',
    valueCents: 1850000,
    currency: 'USD',
    stage: 'NEGOTIATION',
    expectedCloseAt: new Date('2027-01-15T00:00:00.000Z'),
    description: 'Four manufacturing hubs in scope.',
    createdAt: new Date('2026-12-08T00:00:00.000Z'),
    updatedAt: new Date('2026-12-08T00:00:00.000Z'),
    ...overrides,
  };
}

describe('DealsService', () => {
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
  let service: DealsService;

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
    service = new DealsService(repo as unknown as DealsRepository);
  });

  it('requires a Deal Title when creating a deal', async () => {
    await expect(service.create({ title: '   ' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects invalid stage, currency, value, and close date on create', async () => {
    await expect(
      service.create({ title: 'Renewal', stage: 'INVALID' as never }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ title: 'Renewal', currency: 'XYZ' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ title: 'Renewal', valueCents: -1 }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ title: 'Renewal', expectedCloseAt: 'not-a-date' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns paginated deals with values and related names', async () => {
    repo.findManyPaginated.mockResolvedValue({
      items: [makeDealRow()],
      total: 18,
    });

    const result = await service.findAll({
      page: '2',
      pageSize: '10',
      sortBy: 'valueCents',
      sortOrder: 'desc',
      stage: 'NEGOTIATION,WON',
    });

    expect(result.meta).toEqual({
      total: 18,
      page: 2,
      pageSize: 10,
      pageCount: 2,
    });
    expect(result.items[0].value).toBe(18500);
    expect(result.items[0].valueCents).toBe(1850000);
    expect(result.items[0].companyName).toBe('Northstar Robotics');
    expect(result.items[0].contactName).toBe('Elena Vance');
    expect(result.items[0].contact?.email).toBe('elena@northstar.io');
  });

  it('throws NotFoundException when findOne misses', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('validates mass update fields and delegates cleanly', async () => {
    repo.massUpdate.mockResolvedValue({ updatedCount: 3 });

    const result = await service.massUpdate({
      ids: ['d1', 'd2', 'd3'],
      field: 'stage',
      value: 'WON',
    });

    expect(result).toEqual({ updatedCount: 3 });
    expect(repo.massUpdate).toHaveBeenCalledWith(
      { ids: ['d1', 'd2', 'd3'] },
      { stage: 'WON' },
      undefined,
    );

    await expect(
      service.massUpdate({
        ids: ['d1'],
        field: 'stage',
        value: 'INVALID_STAGE',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('parses a mass-updated expected close date and validates currency', async () => {
    repo.massUpdate.mockResolvedValue({ updatedCount: 2 });

    await service.massUpdate({
      ids: ['d1', 'd2'],
      field: 'expectedCloseAt',
      value: '2027-03-31',
    });

    expect(repo.massUpdate).toHaveBeenCalledWith(
      { ids: ['d1', 'd2'] },
      { expectedCloseAt: new Date('2027-03-31') },
      undefined,
    );

    await expect(
      service.massUpdate({
        ids: ['d1'],
        field: 'currency',
        value: 'XYZ',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('exports CSV and JSON with requested columns', async () => {
    repo.findForExport.mockResolvedValue([makeDealRow()]);

    const csvExport = await service.exportDeals({
      ids: ['deal_1'],
      format: 'csv',
      columns: ['title', 'companyName', 'stage', 'value', 'currency'],
    });

    expect(csvExport.contentType).toContain('text/csv');
    expect(csvExport.content).toContain(
      'Deal Title,Company,Stage,Value,Currency',
    );
    expect(csvExport.content).toContain(
      'Northstar multi-site rollout,Northstar Robotics,NEGOTIATION,18500,USD',
    );

    const jsonExport = await service.exportDeals({
      ids: ['deal_1'],
      format: 'json',
      columns: ['contactName', 'value'],
    });
    expect(jsonExport.contentType).toContain('application/json');
    expect(JSON.parse(jsonExport.content)).toEqual([
      { contactName: 'Elena Vance', value: 18500 },
    ]);
  });
});
