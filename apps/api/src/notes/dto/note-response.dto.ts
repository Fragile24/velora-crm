import type { NoteEntityType, Prisma } from '../../generated/prisma/client.js';

export type NoteWithAuthor = Prisma.NoteGetPayload<{
  include: {
    createdBy: { select: { id: true; name: true; email: true } };
  };
}>;

export interface NoteAuthorDto {
  id: string;
  name: string;
  email: string;
}

export interface NoteResponseDto {
  id: string;
  entityType: NoteEntityType;
  entityId: string;
  bodyHtml: string;
  createdById: string | null;
  author: NoteAuthorDto | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toNoteResponse(note: NoteWithAuthor): NoteResponseDto {
  return {
    id: note.id,
    entityType: note.entityType,
    entityId: note.entityId,
    bodyHtml: note.bodyHtml,
    createdById: note.createdById,
    author: note.createdBy
      ? {
          id: note.createdBy.id,
          name: note.createdBy.name,
          email: note.createdBy.email,
        }
      : null,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  };
}
