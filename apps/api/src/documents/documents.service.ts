import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { hasPlanFeature } from '../billing/billing.constants.js';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
} from '../common/pagination/pagination.util.js';
import type { DocumentEntityType } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import {
  TenantContextService,
  type ActiveActor,
} from '../tenancy/tenant-context.service.js';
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
import {
  DOCUMENT_ENTITY_TYPES,
  MAX_DOCUMENT_BYTES,
} from './documents.constants.js';
import { DocumentsRepository } from './documents.repository.js';

const ENTITY_READ_PERMISSION: Record<DocumentEntityType, string> = {
  LEAD: PERMISSIONS.LEADS_READ,
  ACCOUNT: PERMISSIONS.ACCOUNTS_READ,
  CONTACT: PERMISSIONS.CONTACTS_READ,
  DEAL: PERMISSIONS.DEALS_READ,
  CAMPAIGN: PERMISSIONS.CAMPAIGNS_READ,
  ACTIVITY: PERMISSIONS.ACTIVITIES_READ,
};

const SAFE_MIME_TYPE_PATTERN =
  /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i;

const DANGEROUS_MIME_TYPES = new Set([
  'text/html',
  'application/xhtml+xml',
  'image/svg+xml',
  'application/xml',
  'text/xml',
  'application/javascript',
  'text/javascript',
  'application/ecmascript',
  'text/ecmascript',
  'application/x-javascript',
  'text/x-javascript',
]);

function sanitizeMimeType(raw: string | undefined): string {
  const base = (raw ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (!SAFE_MIME_TYPE_PATTERN.test(base)) {
    return 'application/octet-stream';
  }
  if (
    DANGEROUS_MIME_TYPES.has(base) ||
    base.includes('+xml') ||
    base.includes('html') ||
    base.includes('javascript')
  ) {
    return 'application/octet-stream';
  }
  return base.slice(0, 255);
}

function normalizeFileName(raw: string): string {
  const withoutPath = raw.split(/[\\/]/).pop() ?? raw;
  const cleaned = withoutPath.replace(/\p{Cc}/gu, '').trim();

  if (!cleaned) return 'document';
  return cleaned.length > 255 ? cleaned.slice(-255) : cleaned;
}

function isMissingFile(
  file: Express.Multer.File | undefined,
): file is undefined {
  return !file || !file.buffer || file.buffer.byteLength <= 0;
}

@Injectable()
export class DocumentsService {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
    @Optional() private readonly tenantContext?: TenantContextService,
  ) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
    actor?: ActiveActor,
  ): Promise<PaginatedResponse<DocumentResponseDto>> {
    const query = parseDocumentListQuery(rawQuery);
    const effectiveActor = actor ?? this.tenantContext?.getActor();

    if (query.entityType) {
      this.assertEntityAccess(query.entityType, effectiveActor);
    } else if (Array.isArray(effectiveActor?.permissions)) {
      const permissions = effectiveActor.permissions;
      const plan = this.tenantContext?.get()?.plan;
      const allowedEntityTypes = DOCUMENT_ENTITY_TYPES.filter((type) => {
        if (type === 'CAMPAIGN' && plan && !hasPlanFeature(plan, 'campaigns')) {
          return false;
        }
        return permissions.includes(ENTITY_READ_PERMISSION[type]);
      });
      if (allowedEntityTypes.length === 0) {
        return buildPaginatedResponse([], 0, query.page, query.pageSize);
      }
      const { items, total } =
        await this.documentsRepository.findManyPaginated({
          ...query,
          allowedEntityTypes,
        });
      return buildPaginatedResponse(
        items.map(toDocumentResponse),
        total,
        query.page,
        query.pageSize,
      );
    }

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
    this.assertEntityAccess(entityType, actor);
    const entityId = parseDocumentEntityId(input?.entityId);

    if (isMissingFile(file)) {
      throw new BadRequestException('Choose a file to upload');
    }
    const reportedSize = Math.max(file.size, file.buffer.byteLength);
    const actualSize = file.buffer.byteLength;
    if (!Number.isFinite(reportedSize) || actualSize <= 0) {
      throw new BadRequestException('Choose a file to upload');
    }
    if (reportedSize > MAX_DOCUMENT_BYTES || actualSize > MAX_DOCUMENT_BYTES) {
      throw new BadRequestException('Documents must be 5 MB or smaller');
    }

    const createDocument = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      if (tx) {
        await this.entitlements?.assertStorageCapacity(actualSize, undefined, tx);
      } else {
        await this.entitlements?.assertStorageCapacity(actualSize);
      }

      const data = new Uint8Array(file.buffer.byteLength);
      data.set(file.buffer);

      const input = {
        entityType,
        entityId,
        name: normalizeFileName(file.originalname),
        mimeType: sanitizeMimeType(file.mimetype),
        sizeBytes: actualSize,
        data,
        uploadedById: actor.userId,
      };
      return tx
        ? this.documentsRepository.create(input, tx, tenantId)
        : this.documentsRepository.create(input);
    };

    const document =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('storage', createDocument)
        : await createDocument();

    return toDocumentResponse(document);
  }

  async download(id: string, actor?: ActiveActor) {
    const effectiveActor = actor ?? this.tenantContext?.getActor();
    if (
      Array.isArray(effectiveActor?.permissions) &&
      typeof this.documentsRepository.findEntityTypeById === 'function'
    ) {
      const entityType =
        await this.documentsRepository.findEntityTypeById(id);
      if (!entityType) {
        throw new NotFoundException('Document not found');
      }
      this.assertEntityAccess(entityType, effectiveActor);
      const document = await this.documentsRepository.findForDownload(id);
      if (!document) {
        throw new NotFoundException('Document not found');
      }
      return document;
    }

    const document = await this.documentsRepository.findForDownload(id);
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    if ('entityType' in document && document.entityType) {
      this.assertEntityAccess(document.entityType, effectiveActor);
    }
    return document;
  }

  async remove(id: string, actor?: ActiveActor) {
    const effectiveActor = actor ?? this.tenantContext?.getActor();
    if (Array.isArray(effectiveActor?.permissions)) {
      const entityType = await this.documentsRepository.findEntityTypeById(id);
      if (!entityType) {
        throw new NotFoundException('Document not found');
      }
      this.assertEntityAccess(entityType, effectiveActor);
    }
    return this.documentsRepository.remove(id);
  }

  private assertEntityAccess(
    entityType: DocumentEntityType,
    actor?: ActiveActor,
  ): void {
    if (entityType === 'CAMPAIGN') {
      this.entitlements?.assertFeature('campaigns');
    }
    const effectiveActor = actor ?? this.tenantContext?.getActor();
    if (!Array.isArray(effectiveActor?.permissions)) {
      return;
    }
    const required = ENTITY_READ_PERMISSION[entityType];
    if (!effectiveActor.permissions.includes(required)) {
      throw new ForbiddenException('You do not have access to this record type');
    }
  }
}
