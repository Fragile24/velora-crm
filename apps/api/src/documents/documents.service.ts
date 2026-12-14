import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
} from '../common/pagination/pagination.util.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { UploadDocumentDto } from './dto/upload-document.dto.js';
import {
  parseDocumentEntityId,
  parseDocumentEntityType,
  parseDocumentListQuery,
} from './dto/document-query.dto.js';
import {
  type DocumentResponseDto,
  toDocumentResponse,
} from './dto/document-response.dto.js';
import { MAX_DOCUMENT_BYTES } from './documents.constants.js';
import { DocumentsRepository } from './documents.repository.js';

function normalizeFileName(raw: string): string {
  const withoutPath = raw.split(/[\\/]/).pop() ?? raw;
  const cleaned = withoutPath.replace(/\p{Cc}/gu, '').trim();

  if (!cleaned) return 'document';
  return cleaned.length > 255 ? cleaned.slice(-255) : cleaned;
}

function isMissingFile(
  file: Express.Multer.File | undefined,
): file is undefined {
  return !file || !file.buffer || file.size <= 0;
}

@Injectable()
export class DocumentsService {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
  ) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<PaginatedResponse<DocumentResponseDto>> {
    const query = parseDocumentListQuery(rawQuery);
    const { items, total } =
      await this.documentsRepository.findManyPaginated(query);
    return buildPaginatedResponse(
      items.map(toDocumentResponse),
      total,
      query.page,
      query.pageSize,
    );
  }

  async upload(
    input: UploadDocumentDto,
    file: Express.Multer.File | undefined,
    actor: ActiveActor,
  ): Promise<DocumentResponseDto> {
    const entityType = parseDocumentEntityType(input?.entityType);
    const entityId = parseDocumentEntityId(input?.entityId);

    if (isMissingFile(file)) {
      throw new BadRequestException('Choose a file to upload');
    }
    const actualSize = Math.max(file.size, file.buffer.byteLength);
    if (!Number.isFinite(actualSize) || actualSize <= 0) {
      throw new BadRequestException('Choose a file to upload');
    }
    if (actualSize > MAX_DOCUMENT_BYTES) {
      throw new BadRequestException('Documents must be 5 MB or smaller');
    }

    const createDocument = async () => {
      await this.entitlements?.assertStorageCapacity(actualSize);

      const data = new Uint8Array(file.buffer.byteLength);
      data.set(file.buffer);

      return this.documentsRepository.create({
        entityType,
        entityId,
        name: normalizeFileName(file.originalname),
        mimeType: (file.mimetype || 'application/octet-stream').slice(0, 255),
        sizeBytes: actualSize,
        data,
        uploadedById: actor.userId,
      });
    };

    const document =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('storage', createDocument)
        : await createDocument();

    return toDocumentResponse(document);
  }

  async download(id: string) {
    const document = await this.documentsRepository.findForDownload(id);
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    return document;
  }

  remove(id: string) {
    return this.documentsRepository.remove(id);
  }
}
