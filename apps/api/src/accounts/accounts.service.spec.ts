import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { AccountsRepository } from './accounts.repository.js';
import { AccountsService } from './accounts.service.js';

function makeAccountRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'account_1',
    tenantId: 'tenant_1',
    ownerId: 'user_1',
    owner: { id: 'user_1', name: 'Maya Lin', email: 'maya@velora.io' },
    name: 'Northstar Robotics',
    domain: 'northstar.io',
    type: 'CUSTOMER',
    industry: 'Manufacturing',
    email: 'hello@northstar.io',
    phone: '+1-415-555-0100',
    fax: null,
    website: 'https://northstar.io',
    noOfEmployees: 420,
    annualRevenue: '18500000.00',
    country: 'United States',
    building: 'Suite 900',
    street: '420 22nd Street',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94107',
    coordinates: '37.7582, -122.3853',
    description: 'Strategic manufacturing account.',
    _count: { contacts: 12, deals: 4 },
    createdAt: new Date('2026-12-08T00:00:00.000Z'),
    updatedAt: new Date('2026-12-08T00:00:00.000Z'),
    ...overrides,
  };
}

describe('AccountsService', () => {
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
  let service: AccountsService;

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
    service = new AccountsService(repo as unknown as AccountsRepository);
  });

  it('requires a Account Name when creating a account', async () => {
    await expect(service.create({ name: '   ' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('validates avatar URLs on create', async () => {
    repo.create.mockResolvedValue(
      makeAccountRow({ avatarUrl: 'https://cdn.velora.io/northstar.png' }),
    );

    await expect(
      service.create({ name: 'Acme', avatarUrl: 'ftp://example.com/logo.png' }),
    ).rejects.toThrow(BadRequestException);

    await service.create({
      name: 'Acme',
      avatarUrl: 'https://cdn.velora.io/northstar.png',
    });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        avatarUrl: 'https://cdn.velora.io/northstar.png',
      }),
    );
  });

  it('rejects invalid email, type, and negative numbers', async () => {
    await expect(
      service.create({ name: 'Acme', email: 'not-an-email' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ name: 'Acme', type: 'INVALID' as never }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ name: 'Acme', noOfEmployees: -5 }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ name: 'Acme', annualRevenue: -1 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('normalizes domain/email and returns paginated accounts with counts', async () => {
    repo.create.mockResolvedValue(makeAccountRow());
    repo.findManyPaginated.mockResolvedValue({
      items: [makeAccountRow()],
      total: 32,
    });

    await service.create({
      name: '  Northstar Robotics ',
      domain: ' NORTHSTAR.IO ',
      email: ' HELLO@NORTHSTAR.IO ',
    });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Northstar Robotics',
        domain: 'northstar.io',
        email: 'hello@northstar.io',
      }),
    );

    const result = await service.findAll({
      page: '2',
      pageSize: '10',
      sortBy: 'annualRevenue',
      sortOrder: 'desc',
      type: 'CUSTOMER,PARTNER',
    });

    expect(result.meta).toEqual({
      total: 32,
      page: 2,
      pageSize: 10,
      pageCount: 4,
    });
    expect(result.items[0].annualRevenue).toBe(18500000);
    expect(result.items[0].contactCount).toBe(12);
    expect(result.items[0].dealCount).toBe(4);
  });

  it('throws NotFoundException when findOne misses', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('validates mass update fields and delegates cleanly', async () => {
    repo.massUpdate.mockResolvedValue({ updatedCount: 5 });

    const result = await service.massUpdate({
      ids: ['c1', 'c2', 'c3', 'c4', 'c5'],
      field: 'type',
      value: 'CUSTOMER',
    });

    expect(result).toEqual({ updatedCount: 5 });
    expect(repo.massUpdate).toHaveBeenCalledWith(
      { ids: ['c1', 'c2', 'c3', 'c4', 'c5'] },
      { type: 'CUSTOMER' },
      undefined,
    );

    await expect(
      service.massUpdate({
        ids: ['c1'],
        field: 'type',
        value: 'INVALID_TYPE',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('exports CSV and JSON with requested columns', async () => {
    repo.findForExport.mockResolvedValue([makeAccountRow()]);

    const csvExport = await service.exportAccounts({
      ids: ['account_1'],
      format: 'csv',
      columns: ['name', 'domain', 'type', 'annualRevenue', 'contactCount'],
    });

    expect(csvExport.contentType).toContain('text/csv');
    expect(csvExport.content).toContain(
      'Account Name,Domain,Type,Annual Revenue,Contacts',
    );
    expect(csvExport.content).toContain(
      'Northstar Robotics,northstar.io,CUSTOMER,18500000,12',
    );

    const jsonExport = await service.exportAccounts({
      ids: ['account_1'],
      format: 'json',
      columns: ['name', 'dealCount'],
    });
    expect(jsonExport.contentType).toContain('application/json');
    expect(JSON.parse(jsonExport.content)).toEqual([
      { name: 'Northstar Robotics', dealCount: 4 },
    ]);
  });
});
