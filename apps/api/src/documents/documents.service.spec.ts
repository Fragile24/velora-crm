import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { MAX_DOCUMENT_BYTES } from './documents.constants.js';
import type { DocumentsRepository } from './documents.repository.js';
import { DocumentsService } from './documents.service.js';

const ACTOR = { userId: 'user_1' } as ActiveActor;

function makeDocumentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'document_1',
    entityType: 'LEAD',
    entityId: 'lead_1',
    entityName: 'Elena Vance',
    name: 'proposal.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2_048,
    uploadedById: 'user_1',
    uploadedBy: {
      id: 'user_1',
      name: 'Maya Lin',
      email: 'maya@velora.io',
    },
    createdAt: new Date('2026-12-08T00:00:00.000Z'),
    ...overrides,
  };
}

function makeFile(overrides: Partial<Express.Multer.File> = {}) {
  return {
    fieldname: 'file',
    originalname: 'proposal.pdf',
    encoding: '7bit',
    mimetype: 'application/pdf',
    size: 3,
    buffer: Buffer.from('abc'),
    ...overrides,
  } as Express.Multer.File;
}

describe('DocumentsService', () => {
  let repo: {
    findManyPaginated: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    findForDownload: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let service: DocumentsService;

  beforeEach(() => {
    repo = {
      findManyPaginated: vi.fn(),
      create: vi.fn(),
      findForDownload: vi.fn(),
      remove: vi.fn(),
    };
    service = new DocumentsService(repo as unknown as DocumentsRepository);
  });

  it('lists documents with pagination and entity names', async () => {
    repo.findManyPaginated.mockResolvedValue({
      items: [makeDocumentRow()],
      total: 1,
    });

    const result = await service.findAll({
      entityType: 'LEAD',
      entityId: 'lead_1',
    });

    expect(repo.findManyPaginated).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'LEAD',
        entityId: 'lead_1',
        page: 1,
      }),
    );
    expect(result.meta.total).toBe(1);
    expect(result.items[0]).toMatchObject({
      name: 'proposal.pdf',
      entityName: 'Elena Vance',
      uploadedBy: { name: 'Maya Lin' },
    });
  });

  it('requires a file and enforces the 5 MB cap', async () => {
    await expect(
      service.upload(
        { entityType: 'LEAD', entityId: 'lead_1' },
        undefined,
        ACTOR,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.upload(
        { entityType: 'LEAD', entityId: 'lead_1' },
        makeFile({ size: MAX_DOCUMENT_BYTES + 1 }),
        ACTOR,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('normalizes the filename and stores upload metadata', async () => {
    repo.create.mockResolvedValue(
      makeDocumentRow({ name: 'renamed proposal.pdf' }),
    );

    await service.upload(
      { entityType: 'LEAD', entityId: 'lead_1' },
      makeFile({ originalname: 'C:\\fakepath\\renamed proposal.pdf' }),
      ACTOR,
    );

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'LEAD',
        entityId: 'lead_1',
        name: 'renamed proposal.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 3,
        uploadedById: 'user_1',
      }),
    );
  });

  it('throws NotFoundException when a download target is missing', async () => {
    repo.findForDownload.mockResolvedValue(null);
    await expect(service.download('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('delegates deletion to the repository', async () => {
    repo.remove.mockResolvedValue({ id: 'document_1', deleted: true });
    await expect(service.remove('document_1')).resolves.toEqual({
      id: 'document_1',
      deleted: true,
    });
  });

  it('coerces dangerous upload MIME types like text/html and image/svg+xml to application/octet-stream', async () => {
    repo.create.mockResolvedValue(
      makeDocumentRow({ mimeType: 'application/octet-stream' }),
    );

    await service.upload(
      { entityType: 'LEAD', entityId: 'lead_1' },
      makeFile({ mimetype: 'text/html; charset=utf-8' }),
      ACTOR,
    );
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ mimeType: 'application/octet-stream' }),
    );

    await service.upload(
      { entityType: 'LEAD', entityId: 'lead_1' },
      makeFile({ mimetype: 'image/svg+xml' }),
      ACTOR,
    );
    expect(repo.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ mimeType: 'application/octet-stream' }),
    );
  });

  it('rejects document access when the actor lacks the parent entity read permission', async () => {
    const unauthorizedActor = {
      ...ACTOR,
      permissions: ['documents:read', 'documents:create'],
    } as ActiveActor;

    await expect(
      service.findAll({ entityType: 'LEAD' }, unauthorizedActor),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.upload(
        { entityType: 'DEAL', entityId: 'deal_1' },
        makeFile(),
        unauthorizedActor,
      ),
    ).rejects.toThrow(ForbiddenException);

    repo.findForDownload.mockResolvedValue({
      ...makeDocumentRow({ entityType: 'CONTACT' }),
      data: Buffer.from('abc'),
    });
    await expect(
      service.download('document_1', unauthorizedActor),
    ).rejects.toThrow(ForbiddenException);
  });
});
