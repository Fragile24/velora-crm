import type { NoteEntityType } from '../../generated/prisma/client.js';

export interface CreateNoteDto {
  entityType: NoteEntityType;
  entityId: string;
  bodyHtml: string;
}

export interface UpdateNoteDto {
  bodyHtml: string;
}
