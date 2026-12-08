import type { DocumentEntityType } from '../../generated/prisma/client.js';

export interface DocumentUploaderDto {
  id: string;
  name: string;
  email: string;
}

export interface DocumentResponseDto {
  id: string;
  entityType: DocumentEntityType;
  entityId: string;
  entityName: string | null;
  name: string;
  mimeType: string;
  sizeBytes: number;
  uploadedById: string | null;
  uploadedBy: DocumentUploaderDto | null;
  createdAt: Date;
}

export interface DocumentMetadataRow {
  id: string;
  entityType: DocumentEntityType;
  entityId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  uploadedById: string | null;
  uploadedBy: DocumentUploaderDto | null;
  createdAt: Date;
  entityName?: string | null;
}

export function toDocumentResponse(
  document: DocumentMetadataRow,
): DocumentResponseDto {
  return {
    id: document.id,
    entityType: document.entityType,
    entityId: document.entityId,
    entityName: document.entityName ?? null,
    name: document.name,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    uploadedById: document.uploadedById,
    uploadedBy: document.uploadedBy
      ? {
          id: document.uploadedBy.id,
          name: document.uploadedBy.name,
          email: document.uploadedBy.email,
        }
      : null,
    createdAt: document.createdAt,
  };
}
