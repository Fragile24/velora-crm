import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { ContactsRepository } from './contacts.repository.js';
import { ContactsService } from './contacts.service.js';

function makeContactRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'contact_1',
    tenantId: 'tenant_1',
    ownerId: 'user_1',
    owner: { id: 'user_1', name: 'Maya Lin', email: 'maya@velora.io' },
    accountId: 'account_1',
    account: { id: 'account_1', name: 'Northstar Robotics' },
    firstName: 'Elena',
    lastName: 'Vance',
    email: 'elena@northstar.io',
    secondaryEmail: null,
    phone: '+1-415-555-0141',
    mobile: null,
    fax: null,
    website: 'https://northstar.io',
    title: 'VP of Operations',
    department: 'Operations',
    status: 'ACTIVE',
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
    description: 'Primary operations contact',
    createdAt: new Date('2026-12-08T00:00:00.000Z'),
    updatedAt: new Date('2026-12-08T00:00:00.000Z'),
    ...overrides,
  };
}

describe('ContactsService', () => {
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
  let service: ContactsService;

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
    service = new ContactsService(repo as unknown as ContactsRepository);
  });

  it('requires First Name, Last Name, and Email when creating a contact', async () => {
    await expect(
      service.create({ firstName: '', lastName: 'Vance', email: 'a@b.co' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ firstName: 'Elena', lastName: '  ', email: 'a@b.co' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ firstName: 'Elena', lastName: 'Vance', email: '' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('validates avatar URLs on create', async () => {
    repo.create.mockResolvedValue(
      makeContactRow({ avatarUrl: 'https://cdn.velora.io/elena.png' }),
    );

    await expect(
      service.create({
        firstName: 'Elena',
        lastName: 'Vance',
        email: 'elena@northstar.io',
        avatarUrl: 'file:///etc/passwd',
      }),
    ).rejects.toThrow(BadRequestException);

    await service.create({
      firstName: 'Elena',
      lastName: 'Vance',
      email: 'elena@northstar.io',
      avatarUrl: 'https://cdn.velora.io/elena.png',
    });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        avatarUrl: 'https://cdn.velora.io/elena.png',
      }),
    );
  });

  it('rejects invalid emails on create', async () => {
    await expect(
      service.create({
        firstName: 'Elena',
        lastName: 'Vance',
        email: 'not-an-email',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects invalid statuses on create', async () => {
    await expect(
      service.create({
        firstName: 'Elena',
        lastName: 'Vance',
        email: 'elena@northstar.io',
        status: 'INVALID' as never,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('normalizes emails and returns paginated contacts with computed fullName', async () => {
    repo.create.mockResolvedValue(makeContactRow());
    repo.findManyPaginated.mockResolvedValue({
      items: [makeContactRow()],
      total: 42,
    });

    const created = await service.create({
      firstName: '  Elena ',
      lastName: ' Vance ',
      email: ' ELENA@NORTHSTAR.IO ',
    });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        firstName: 'Elena',
        lastName: 'Vance',
        email: 'elena@northstar.io',
      }),
    );
    expect(created.fullName).toBe('Elena Vance');

    const result = await service.findAll({
      page: '3',
      pageSize: '10',
      sortBy: 'lastName',
      sortOrder: 'asc',
      status: 'ACTIVE,LEAD',
    });

    expect(result.meta).toEqual({
      total: 42,
      page: 3,
      pageSize: 10,
      pageCount: 5,
    });
    expect(result.items[0].fullName).toBe('Elena Vance');
    expect(result.items[0].accountName).toBe('Northstar Robotics');
    expect(result.items[0].account).toEqual({
      id: 'account_1',
      name: 'Northstar Robotics',
    });
  });

  it('throws NotFoundException when findOne misses', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('validates mass update field allowlist and delegates cleanly', async () => {
    repo.massUpdate.mockResolvedValue({ updatedCount: 4 });

    const result = await service.massUpdate({
      ids: ['c1', 'c2', 'c3', 'c4'],
      field: 'status',
      value: 'ACTIVE',
    });

    expect(result).toEqual({ updatedCount: 4 });
    expect(repo.massUpdate).toHaveBeenCalledWith(
      { ids: ['c1', 'c2', 'c3', 'c4'] },
      { status: 'ACTIVE' },
      undefined,
    );

    await expect(
      service.massUpdate({
        ids: ['c1'],
        field: 'status',
        value: 'INVALID_STATUS',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('requires subject and body for mass email and reports skipped counts', async () => {
    await expect(
      service.massEmail({ ids: ['c1'], subject: '', body: 'Hello' }),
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
      filters: { status: ['ACTIVE'] },
      subject: 'Hello',
      body: 'Hi {{firstName}}',
    });

    expect(summary.recipientCount).toBe(2);
    expect(summary.skippedOptOutCount).toBe(1);
    expect(summary.skippedNoEmailCount).toBe(1);
  });

  it('exports CSV and JSON with requested columns', async () => {
    repo.findForExport.mockResolvedValue([makeContactRow()]);

    const csvExport = await service.exportContacts({
      ids: ['contact_1'],
      format: 'csv',
      columns: ['firstName', 'lastName', 'accountName', 'emailOptOut'],
    });

    expect(csvExport.contentType).toContain('text/csv');
    expect(csvExport.content).toContain(
      'First Name,Last Name,Account,Email Opt Out',
    );
    expect(csvExport.content).toContain('Elena,Vance,Northstar Robotics,No');

    const jsonExport = await service.exportContacts({
      ids: ['contact_1'],
      format: 'json',
      columns: ['accountName', 'status'],
    });
    expect(jsonExport.contentType).toContain('application/json');
    expect(JSON.parse(jsonExport.content)).toEqual([
      { accountName: 'Northstar Robotics', status: 'ACTIVE' },
    ]);
  });
});
