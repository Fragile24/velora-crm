import { BadRequestException, Injectable } from '@nestjs/common';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { CreateNoteDto, UpdateNoteDto } from './dto/create-note.dto.js';
import {
  parseNoteEntityId,
  parseNoteEntityType,
  parseNoteListQuery,
} from './dto/note-query.dto.js';
import {
  type NoteResponseDto,
  toNoteResponse,
} from './dto/note-response.dto.js';
import { NOTE_MAX_HTML_LENGTH } from './notes.constants.js';
import { NotesRepository } from './notes.repository.js';
import { noteHtmlHasContent, sanitizeNoteHtml } from './notes.sanitize.js';

export interface NoteListResponseDto {
  items: NoteResponseDto[];
}

@Injectable()
export class NotesService {
  constructor(private readonly notesRepository: NotesRepository) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<NoteListResponseDto> {
    const query = parseNoteListQuery(rawQuery);
    const notes = await this.notesRepository.findMany(
      query.entityType,
      query.entityId,
    );
    return { items: notes.map(toNoteResponse) };
  }

  async create(
    input: CreateNoteDto,
    actor: ActiveActor,
  ): Promise<NoteResponseDto> {
    const entityType = parseNoteEntityType(input?.entityType);
    const entityId = parseNoteEntityId(input?.entityId);
    const bodyHtml = this.normalizeBody(input?.bodyHtml);

    const note = await this.notesRepository.create({
      entityType,
      entityId,
      bodyHtml,
      createdById: actor.userId,
    });
    return toNoteResponse(note);
  }

  async update(id: string, input: UpdateNoteDto): Promise<NoteResponseDto> {
    const bodyHtml = this.normalizeBody(input?.bodyHtml);
    const note = await this.notesRepository.update(id, bodyHtml);
    return toNoteResponse(note);
  }

  remove(id: string) {
    return this.notesRepository.remove(id);
  }

  private normalizeBody(value: unknown): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadRequestException('Note content is required');
    }

    const sanitized = sanitizeNoteHtml(value);
    if (!noteHtmlHasContent(sanitized)) {
      throw new BadRequestException('Note content cannot be empty');
    }
    if (sanitized.length > NOTE_MAX_HTML_LENGTH) {
      throw new BadRequestException('Note content is too long');
    }
    return sanitized;
  }
}
