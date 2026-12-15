import { Injectable, NotFoundException } from '@nestjs/common';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { NoteEntityType } from '../generated/prisma/client.js';
import type { NoteWithAuthor } from './dto/note-response.dto.js';
import { NOTE_ENTITY_LABELS } from './notes.constants.js';

const AUTHOR_INCLUDE = {
  createdBy: { select: { id: true, name: true, email: true } },
} as const;

export interface CreateNoteRecordInput {
  entityType: NoteEntityType;
  entityId: string;
  bodyHtml: string;
  createdById: string | null;
}

@Injectable()
export class NotesRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findMany(
    entityType: NoteEntityType,
    entityId: string,
  ): Promise<NoteWithAuthor[]> {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.note.findMany({
        where: { tenantId, entityType, entityId },
        include: AUTHOR_INCLUDE,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 200,
      }),
    );
  }

  findById(id: string): Promise<NoteWithAuthor | null> {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.note.findFirst({
        where: { id, tenantId },
        include: AUTHOR_INCLUDE,
      }),
    );
  }

  create(input: CreateNoteRecordInput): Promise<NoteWithAuthor> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await this.assertEntityExists(
        tx,
        tenantId,
        input.entityType,
        input.entityId,
      );

      return tx.note.create({
        data: {
          tenantId,
          entityType: input.entityType,
          entityId: input.entityId,
          bodyHtml: input.bodyHtml,
          createdById: input.createdById,
        },
        include: AUTHOR_INCLUDE,
      });
    });
  }

  update(id: string, bodyHtml: string): Promise<NoteWithAuthor> {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const existing = await tx.note.findFirst({
        where: { id, tenantId },
        select: { id: true },
      });
      if (!existing) {
        throw new NotFoundException('Note not found');
      }

      return tx.note.update({
        where: { id },
        data: { bodyHtml },
        include: AUTHOR_INCLUDE,
      });
    });
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.note.deleteMany({ where: { id, tenantId } });
      if (result.count === 0) {
        throw new NotFoundException('Note not found');
      }
      return { id, deleted: true };
    });
  }

  private async assertEntityExists(
    tx: TenantTransactionClient,
    tenantId: string,
    entityType: NoteEntityType,
    entityId: string,
  ): Promise<void> {
    let found: { id: string } | null = null;

    switch (entityType) {
      case 'LEAD':
        found = await tx.lead.findFirst({
          where: { id: entityId, tenantId },
          select: { id: true },
        });
        break;
      case 'ACCOUNT':
        found = await tx.account.findFirst({
          where: { id: entityId, tenantId },
          select: { id: true },
        });
        break;
      case 'CONTACT':
        found = await tx.contact.findFirst({
          where: { id: entityId, tenantId },
          select: { id: true },
        });
        break;
      case 'DEAL':
        found = await tx.deal.findFirst({
          where: { id: entityId, tenantId },
          select: { id: true },
        });
        break;
      case 'CAMPAIGN':
        found = await tx.campaign.findFirst({
          where: { id: entityId, tenantId },
          select: { id: true },
        });
        break;
      case 'ACTIVITY':
        found = await tx.activity.findFirst({
          where: { id: entityId, tenantId },
          select: { id: true },
        });
        break;
    }

    if (!found) {
      throw new NotFoundException(
        `${NOTE_ENTITY_LABELS[entityType]} not found in this workspace`,
      );
    }
  }
}
