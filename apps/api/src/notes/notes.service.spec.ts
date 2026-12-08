import { BadRequestException } from '@nestjs/common';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { NotesRepository } from './notes.repository.js';
import { NotesService } from './notes.service.js';

const ACTOR = { userId: 'user_1' } as ActiveActor;

function makeNoteRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'note_1',
    tenantId: 'tenant_1',
    entityType: 'LEAD',
    entityId: 'lead_1',
    bodyHtml: '<p>Follow up next week.</p>',
    createdById: 'user_1',
    createdBy: {
      id: 'user_1',
      name: 'Maya Lin',
      email: 'maya@velora.io',
    },
    createdAt: new Date('2026-12-08T00:00:00.000Z'),
    updatedAt: new Date('2026-12-08T00:00:00.000Z'),
    ...overrides,
  };
}

describe('NotesService', () => {
  let repo: {
    findMany: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let service: NotesService;

  beforeEach(() => {
    repo = {
      findMany: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    };
    service = new NotesService(repo as unknown as NotesRepository);
  });

  it('lists notes for an entity and maps the author', async () => {
    repo.findMany.mockResolvedValue([makeNoteRow()]);

    const result = await service.findAll({
      entityType: 'LEAD',
      entityId: 'lead_1',
    });

    expect(repo.findMany).toHaveBeenCalledWith('LEAD', 'lead_1');
    expect(result.items[0]).toMatchObject({
      id: 'note_1',
      bodyHtml: '<p>Follow up next week.</p>',
      author: {
        id: 'user_1',
        name: 'Maya Lin',
        email: 'maya@velora.io',
      },
    });
  });

  it('rejects an invalid entity type on list', async () => {
    await expect(
      service.findAll({ entityType: 'INVOICE', entityId: 'lead_1' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('sanitizes note HTML and records the current actor', async () => {
    repo.create.mockImplementation((input) =>
      Promise.resolve(
        makeNoteRow({
          entityType: input.entityType,
          entityId: input.entityId,
          bodyHtml: input.bodyHtml,
        }),
      ),
    );

    await service.create(
      {
        entityType: 'LEAD',
        entityId: 'lead_1',
        bodyHtml:
          '<p onclick="steal()">Hello <script>alert(1)</script><b>world</b></p>',
      },
      ACTOR,
    );

    const payload = repo.create.mock.calls[0][0];
    expect(payload.createdById).toBe('user_1');
    expect(payload.bodyHtml).not.toContain('script');
    expect(payload.bodyHtml).not.toContain('onclick');
    expect(payload.bodyHtml).toContain('<b>world</b>');
  });

  it('rejects empty note content', async () => {
    await expect(
      service.create(
        { entityType: 'LEAD', entityId: 'lead_1', bodyHtml: '   ' },
        ACTOR,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create(
        { entityType: 'LEAD', entityId: 'lead_1', bodyHtml: '<p><br></p>' },
        ACTOR,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('sanitizes updates and rejects clearing a note', async () => {
    repo.update.mockResolvedValue(makeNoteRow({ bodyHtml: '<p>Updated</p>' }));

    const result = await service.update('note_1', {
      bodyHtml: '<p>Updated</p><script>alert(1)</script>',
    });

    expect(repo.update).toHaveBeenCalledWith('note_1', '<p>Updated</p>');
    expect(result.bodyHtml).toBe('<p>Updated</p>');

    await expect(
      service.update('note_1', { bodyHtml: '<p><br></p>' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('delegates deletion to the repository', async () => {
    repo.remove.mockResolvedValue({ id: 'note_1', deleted: true });

    await expect(service.remove('note_1')).resolves.toEqual({
      id: 'note_1',
      deleted: true,
    });
  });
});
