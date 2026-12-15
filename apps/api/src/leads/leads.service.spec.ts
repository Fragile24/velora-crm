import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { LeadsRepository } from './leads.repository.js';
import { LeadsService } from './leads.service.js';

function makeLeadRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'lead_1',
    tenantId: 'tenant_1',
    ownerId: 'user_1',
    owner: { id: 'user_1', name: 'Maya Lin', email: 'maya@velora.io' },
    firstName: 'Elena',
    lastName: 'Vance',
    company: 'Northstar Robotics',
    title: 'VP of Operations',
    email: 'elena@northstar.io',
    secondaryEmail: null,
    phone: '+1-415-555-0141',
    mobile: null,
    fax: null,
    website: 'https://northstar.io',
    leadSource: 'TRADE_SHOW',
    leadStatus: 'NEW',
    industry: 'Manufacturing',
    noOfEmployees: 420,
    annualRevenue: '18500000.00',
    rating: 'HOT',
    emailOptOut: false,
    skypeId: null,
    twitter: '@elenavance',
    country: 'United States',
    building: 'Suite 900',
    street: '420 22nd Street',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94107',
    coordinates: '37.7582, -122.3853',
    description: 'Enterprise prospect',
    createdAt: new Date('2026-12-08T00:00:00.000Z'),
    updatedAt: new Date('2026-12-08T00:00:00.000Z'),
    ...overrides,
  };
}

describe('LeadsService', () => {
  let repo: {
    findManyPaginated: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    massUpdate: ReturnType<typeof vi.fn>;
    massDelete: ReturnType<typeof vi.fn>;
    findForMassEmailAndRecordLog: ReturnType<typeof vi.fn>;
    findForExport: ReturnType<typeof vi.fn>;
  };
  let service: LeadsService;

  beforeEach(() => {
    repo = {
      findManyPaginated: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      massUpdate: vi.fn(),
      massDelete: vi.fn(),
      findForMassEmailAndRecordLog: vi.fn(),
      findForExport: vi.fn(),
    };
    service = new LeadsService(repo as unknown as LeadsRepository);
  });

  it('requires Company and Last Name when creating a lead', async () => {
    await expect(
      service.create({ company: '', lastName: 'Vance' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ company: 'Acme', lastName: '  ' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('validates avatar URLs on create', async () => {
    repo.create.mockResolvedValue(
      makeLeadRow({ avatarUrl: 'https://cdn.velora.io/elena.png' }),
    );

    await expect(
      service.create({
        company: 'Acme',
        lastName: 'Vance',
        avatarUrl: 'javascript:alert(1)',
      }),
    ).rejects.toThrow(BadRequestException);

    await service.create({
      company: 'Acme',
      lastName: 'Vance',
      avatarUrl: ' https://cdn.velora.io/elena.png ',
    });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        avatarUrl: 'https://cdn.velora.io/elena.png',
      }),
    );

    const uploadedAvatar = 'data:image/png;base64,iVBORw0KGgo=';
    await service.create({
      company: 'Acme',
      lastName: 'Vance',
      avatarUrl: uploadedAvatar,
    });
    expect(repo.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ avatarUrl: uploadedAvatar }),
    );

    await expect(
      service.create({
        company: 'Acme',
        lastName: 'Vance',
        avatarUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects invalid emails on create', async () => {
    await expect(
      service.create({
        company: 'Acme',
        lastName: 'Vance',
        email: 'not-an-email',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns paginated leads with numeric annualRevenue and computed fullName', async () => {
    repo.findManyPaginated.mockResolvedValue({
      items: [makeLeadRow()],
      total: 32,
    });

    const result = await service.findAll({
      page: '2',
      pageSize: '10',
      sortBy: 'company',
      sortOrder: 'asc',
      leadStatus: 'NEW,CONTACTED',
    });

    expect(result.meta).toEqual({
      total: 32,
      page: 2,
      pageSize: 10,
      pageCount: 4,
    });
    expect(result.items[0].fullName).toBe('Elena Vance');
    expect(result.items[0].annualRevenue).toBe(18500000);
  });

  it('throws NotFoundException when findOne misses', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('validates mass update field allowlist and delegates cleanly', async () => {
    repo.massUpdate.mockResolvedValue({ updatedCount: 3 });

    const result = await service.massUpdate({
      ids: ['l1', 'l2', 'l3'],
      field: 'leadStatus',
      value: 'PRE_QUALIFIED',
    });

    expect(result).toEqual({ updatedCount: 3 });
    expect(repo.massUpdate).toHaveBeenCalledWith(
      { ids: ['l1', 'l2', 'l3'] },
      { leadStatus: 'PRE_QUALIFIED' },
      undefined,
    );

    await expect(
      service.massUpdate({
        ids: ['l1'],
        field: 'leadStatus',
        value: 'INVALID_STATUS',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('requires subject and body for mass email and reports skipped counts', async () => {
    await expect(
      service.massEmail({ ids: ['l1'], subject: '', body: 'Hello' }),
    ).rejects.toThrow(BadRequestException);

    repo.findForMassEmailAndRecordLog.mockResolvedValue({
      id: 'log_1',
      subject: 'Hello',
      recipientCount: 2,
      skippedOptOutCount: 1,
      skippedNoEmailCount: 1,
      createdAt: new Date('2026-12-08T10:00:00.000Z'),
    });

    const summary = await service.massEmail({
      selectAllMatching: true,
      filters: { leadStatus: ['NEW'] },
      subject: 'Hello',
      body: 'Hi {{firstName}}',
    });

    expect(summary.recipientCount).toBe(2);
    expect(summary.skippedOptOutCount).toBe(1);
    expect(summary.skippedNoEmailCount).toBe(1);
  });

  it('exports CSV and JSON with requested columns', async () => {
    repo.findForExport.mockResolvedValue([makeLeadRow()]);

    const csvExport = await service.exportLeads({
      ids: ['lead_1'],
      format: 'csv',
      columns: ['firstName', 'lastName', 'company', 'emailOptOut'],
    });

    expect(csvExport.contentType).toContain('text/csv');
    expect(csvExport.content).toContain(
      'First Name,Last Name,Company,Email Opt Out',
    );
    expect(csvExport.content).toContain('Elena,Vance,Northstar Robotics,No');

    const jsonExport = await service.exportLeads({
      ids: ['lead_1'],
      format: 'json',
      columns: ['company', 'annualRevenue'],
    });
    expect(jsonExport.contentType).toContain('application/json');
    expect(JSON.parse(jsonExport.content)).toEqual([
      { company: 'Northstar Robotics', annualRevenue: 18500000 },
    ]);
  });

  it('rejects unknown bulk filter keys or invalid enum values strictly', async () => {
    await expect(
      service.massUpdate({
        selectAllMatching: true,
        filters: { unknownKey: 'abc' },
        field: 'leadStatus',
        value: 'NEW',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.massUpdate({
        selectAllMatching: true,
        filters: { leadStatus: 'NOT_A_REAL_STATUS' },
        field: 'leadStatus',
        value: 'NEW',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('strips subject newlines and binds actor userId when sending mass email', async () => {
    repo.findForMassEmailAndRecordLog.mockResolvedValue({
      id: 'log_2',
      subject: 'Hello World',
      recipientCount: 1,
      skippedOptOutCount: 0,
      skippedNoEmailCount: 0,
      createdAt: new Date('2026-12-08T10:00:00.000Z'),
    });

    await service.massEmail(
      {
        ids: ['lead_1'],
        subject: 'Hello\r\nWorld',
        body: 'Message body',
      },
      { userId: 'actor_42' } as never,
    );

    expect(repo.findForMassEmailAndRecordLog).toHaveBeenCalledWith(
      { ids: ['lead_1'] },
      'Hello World',
      'Message body',
      'actor_42',
    );
  });
});
