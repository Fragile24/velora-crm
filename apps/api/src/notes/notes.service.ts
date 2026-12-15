import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import type { NoteEntityType } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import {
  TenantContextService,
  type ActiveActor,
} from '../tenancy/tenant-context.service.js';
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

const ENTITY_READ_PERMISSION: Record<NoteEntityType, string> = {
  LEAD: PERMISSIONS.LEADS_READ,
  ACCOUNT: PERMISSIONS.ACCOUNTS_READ,
  CONTACT: PERMISSIONS.CONTACTS_READ,
  DEAL: PERMISSIONS.DEALS_READ,
  CAMPAIGN: PERMISSIONS.CAMPAIGNS_READ,
  ACTIVITY: PERMISSIONS.ACTIVITIES_READ,
};

@Injectable()
export class NotesService {
  constructor(
    private readonly notesRepository: NotesRepository,
    @Optional() private readonly tenantContext?: TenantContextService,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
  ) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
    actor?: ActiveActor,
  ): Promise<NoteListResponseDto> {
    const query = parseNoteListQuery(rawQuery);
    this.assertEntityAccess(query.entityType, actor);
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
    this.assertEntityAccess(entityType, actor);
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

  async update(
    id: string,
    input: UpdateNoteDto,
    actor?: ActiveActor,
  ): Promise<NoteResponseDto> {
    const effectiveActor = actor ?? this.tenantContext?.getActor();
    if (Array.isArray(effectiveActor?.permissions)) {
      const existing = await this.notesRepository.findById(id);
      if (!existing) {
        throw new NotFoundException('Note not found');
      }
      this.assertEntityAccess(existing.entityType, effectiveActor);
    }
    const bodyHtml = this.normalizeBody(input?.bodyHtml);
    const note = await this.notesRepository.update(id, bodyHtml);
    return toNoteResponse(note);
  }

  async remove(id: string, actor?: ActiveActor) {
    const effectiveActor = actor ?? this.tenantContext?.getActor();
    if (Array.isArray(effectiveActor?.permissions)) {
      const existing = await this.notesRepository.findById(id);
      if (!existing) {
        throw new NotFoundException('Note not found');
      }
      this.assertEntityAccess(existing.entityType, effectiveActor);
    }
    return this.notesRepository.remove(id);
  }

  private assertEntityAccess(
    entityType: NoteEntityType,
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

  private normalizeBody(value: unknown): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadRequestException('Note content is required');
    }
    if (value.length > NOTE_MAX_HTML_LENGTH * 2) {
      throw new BadRequestException('Note content is too long');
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
