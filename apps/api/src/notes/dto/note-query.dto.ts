import { BadRequestException } from '@nestjs/common';
import type { NoteEntityType } from '../../generated/prisma/client.js';
import { NOTE_ENTITY_TYPES } from '../notes.constants.js';

export interface NoteListQuery {
  entityType: NoteEntityType;
  entityId: string;
}

const ENTITY_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function readFirst(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

export function parseNoteEntityType(value: unknown): NoteEntityType {
  if (
    typeof value !== 'string' ||
    !NOTE_ENTITY_TYPES.includes(value as NoteEntityType)
  ) {
    throw new BadRequestException(
      `entityType must be one of ${NOTE_ENTITY_TYPES.join(', ')}`,
    );
  }
  return value as NoteEntityType;
}

export function parseNoteEntityId(value: unknown): string {
  if (typeof value !== 'string' || !ENTITY_ID_PATTERN.test(value.trim())) {
    throw new BadRequestException('entityId must be a valid record identifier');
  }
  return value.trim();
}

export function parseNoteListQuery(
  rawQuery: Record<string, string | string[] | undefined>,
): NoteListQuery {
  return {
    entityType: parseNoteEntityType(readFirst(rawQuery.entityType)),
    entityId: parseNoteEntityId(readFirst(rawQuery.entityId)),
  };
}
