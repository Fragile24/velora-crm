import { Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { RecordHistoryService } from '../history/record-history.service.js';
import { CONTACT_HISTORY_FIELDS } from './contacts.history.js';
import type {
  CreateContactDto,
  UpdateContactDto,
} from './dto/create-contact.dto.js';
import type { ResolvedBulkTarget } from './dto/contact-bulk.dto.js';
import type {
  ContactFilterParams,
  ContactListQuery,
} from './dto/contact-query.dto.js';
import type { ContactSortField } from './contacts.constants.js';

const RELATIONS_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
  account: { select: { id: true, name: true } },
} as const;

const MASS_UPDATE_BATCH_SIZE = 1_000;

@Injectable()
export class ContactsRepository {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly history: RecordHistoryService,
  ) {}

  findManyPaginated(query: ContactListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, query);
      const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

      const [items, total] = await Promise.all([
        tx.contact.findMany({
          where,
          include: RELATIONS_INCLUDE,
          orderBy,
          skip: query.skip,
          take: query.take,
        }),
        tx.contact.count({ where }),
      ]);

      return { items, total };
    });
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.contact.findFirst({
        where: { id, tenantId },
        include: RELATIONS_INCLUDE,
      }),
    );
  }

  async create(
    data: CreateContactDto,
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ) {
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
      if (data.ownerId) {
        await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
      }
      if (data.accountId) {
        await this.ensureAccountInTenant(tx, tenantId, data.accountId);
      }

      const created = await tx.contact.create({
        data: {
          tenantId,
          ...this.mapWriteData(data),
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
        },
        include: RELATIONS_INCLUDE,
      });
      await this.history.recordCreate(tx, tenantId, 'CONTACT', created.id);
      return created;
    };
    try {
      return outerTx && outerTenantId
        ? await run(outerTx, outerTenantId)
        : await this.tenantDb.withTenant(run);
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A contact with that email already exists in this workspace',
      });
    }
  }

  async update(id: string, data: UpdateContactDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.contact.findFirst({
          where: { id, tenantId },
          include: RELATIONS_INCLUDE,
        });
        if (!existing) {
          throw new NotFoundException('Contact not found');
        }

        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }
        if (data.accountId) {
          await this.ensureAccountInTenant(tx, tenantId, data.accountId);
        }

        const updated = await tx.contact.update({
          where: { id },
          data: this.mapWriteData(data),
          include: RELATIONS_INCLUDE,
        });
        await this.history.recordUpdates(
          tx,
          tenantId,
          'CONTACT',
          [{ entityId: id, before: existing, after: updated }],
          CONTACT_HISTORY_FIELDS,
        );
        return updated;
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A contact with that email already exists in this workspace',
        notFound: 'Contact not found',
      });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.contact.deleteMany({
        where: { id, tenantId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Contact not found');
      }
      await tx.note.deleteMany({
        where: { tenantId, entityType: 'CONTACT', entityId: id },
      });
      await tx.document.deleteMany({
        where: { tenantId, entityType: 'CONTACT', entityId: id },
      });
      await this.history.recordDeletes(tx, tenantId, 'CONTACT', [id]);
      return { id, deleted: true };
    });
  }

  massUpdate(
    target: ResolvedBulkTarget,
    data: Prisma.ContactUncheckedUpdateManyInput,
    ownerIdToVerify?: string | null,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (ownerIdToVerify) {
        await this.ensureOwnerInTenant(tx, tenantId, ownerIdToVerify);
      }
      const where = this.buildBulkWhereClause(tenantId, target);

      let updatedCount = 0;
      let lastId: string | null = null;
      while (true) {
        const batch: Prisma.ContactGetPayload<{
          include: typeof RELATIONS_INCLUDE;
        }>[] = await tx.contact.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          include: RELATIONS_INCLUDE,
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (batch.length === 0) break;
        lastId = batch[batch.length - 1].id;
        const batchIds = batch.map((contact) => contact.id);
        const result = await tx.contact.updateMany({
          where: { tenantId, id: { in: batchIds } },
          data,
        });
        updatedCount += result.count;

        const after = await tx.contact.findMany({
          where: { tenantId, id: { in: batchIds } },
          include: RELATIONS_INCLUDE,
        });
        const afterById = new Map(
          after.map((contact) => [contact.id, contact]),
        );
        await this.history.recordUpdates(
          tx,
          tenantId,
          'CONTACT',
          batch.flatMap((contact) => {
            const updated = afterById.get(contact.id);
            return updated
              ? [{ entityId: contact.id, before: contact, after: updated }]
              : [];
          }),
          CONTACT_HISTORY_FIELDS,
          { isBulk: true },
        );
        if (batch.length < MASS_UPDATE_BATCH_SIZE) break;
      }

      return { updatedCount };
    }, { timeout: 30_000 });
  }

  massDelete(target: ResolvedBulkTarget) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      let deletedCount = 0;
      let lastId: string | null = null;
      while (true) {
        const rows: { id: string }[] = await tx.contact.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          select: { id: true },
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (rows.length === 0) break;
        lastId = rows[rows.length - 1].id;
        const batchIds = rows.map((contact) => contact.id);
        const result = await tx.contact.deleteMany({
          where: { tenantId, id: { in: batchIds } },
        });
        deletedCount += result.count;
        await tx.note.deleteMany({
          where: { tenantId, entityType: 'CONTACT', entityId: { in: batchIds } },
        });
        await tx.document.deleteMany({
          where: { tenantId, entityType: 'CONTACT', entityId: { in: batchIds } },
        });
        await this.history.recordDeletes(tx, tenantId, 'CONTACT', batchIds, {
          isBulk: true,
        });
        if (rows.length < MASS_UPDATE_BATCH_SIZE) break;
      }
      return { deletedCount };
    }, { timeout: 30_000 });
  }

  findForMassEmailAndRecordLog(
    target: ResolvedBulkTarget,
    subject: string,
    body: string,
    _sentById?: string,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const candidates = await tx.contact.findMany({
        where,
        select: {
          id: true,
          email: true,
          emailOptOut: true,
          firstName: true, lastName: true, title: true, account: { select: { name: true } },
        },
      });

      const deliverableIds: string[] = [];
      const recipients: {
        id: string;
        email: string;
        firstName: string | null;
        lastName: string;
        company: string;
        title: string | null;
      }[] = [];
      let skippedOptOutCount = 0;
      let skippedNoEmailCount = 0;
      const seenEmails = new Set<string>();

      for (const contact of candidates) {
        if (contact.emailOptOut) {
          skippedOptOutCount += 1;
        } else if (!contact.email) {
          skippedNoEmailCount += 1;
        } else {
          const normalizedEmail = contact.email.trim().toLowerCase();
          if (seenEmails.has(normalizedEmail)) continue;
          seenEmails.add(normalizedEmail);
          deliverableIds.push(contact.id);
          recipients.push({
            id: contact.id,
            email: contact.email,
            firstName: contact.firstName ?? null,
            lastName: contact.lastName,
            company: contact.account?.name ?? '',
            title: contact.title ?? null,
          });
        }
      }

      return {
        subject,
        body,
        recipientCount: deliverableIds.length,
        skippedOptOutCount,
        skippedNoEmailCount,
        recipientIds: deliverableIds,
        recipients,
      };
    });
  }

  recordMassEmailLog(input: {
    subject: string;
    body: string;
    recipientIds: string[];
    skippedOptOutCount: number;
    skippedNoEmailCount: number;
    sentById?: string | null;
  }) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.massEmailLog.create({
        data: {
          tenantId,
          entityType: 'CONTACT',
          subject: input.subject,
          body: input.body,
          recipientCount: input.recipientIds.length,
          skippedOptOutCount: input.skippedOptOutCount,
          skippedNoEmailCount: input.skippedNoEmailCount,
          recipientIds: input.recipientIds,
          sentById: input.sentById ?? null,
        },
      }),
    );
  }

  findForExport(
    target: ResolvedBulkTarget,
    sortBy: ContactSortField,
    sortOrder: SortOrder,
  ) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const orderBy = this.buildOrderBy(sortBy, sortOrder);
      return tx.contact.findMany({
        where,
        include: RELATIONS_INCLUDE,
        orderBy,
        take: 10_000,
      });
    });
  }

  private async ensureOwnerInTenant(
    tx: TenantTransactionClient,
    tenantId: string,
    ownerId: string,
  ): Promise<void> {
    const member = await tx.tenantMember.findFirst({
      where: { tenantId, userId: ownerId, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException('Contact owner not found in this workspace');
    }
  }

  private async ensureAccountInTenant(
    tx: TenantTransactionClient,
    tenantId: string,
    accountId: string,
  ): Promise<void> {
    const account = await tx.account.findFirst({
      where: { id: accountId, tenantId },
      select: { id: true },
    });
    if (!account) {
      throw new NotFoundException('Account not found in this workspace');
    }
  }

  private buildBulkWhereClause(
    tenantId: string,
    target: ResolvedBulkTarget,
  ): Prisma.ContactWhereInput {
    if (target.ids) {
      return { tenantId, id: { in: target.ids } };
    }
    return this.buildWhereClause(tenantId, target.filters ?? {});
  }

  private buildWhereClause(
    tenantId: string,
    filters: ContactFilterParams,
  ): Prisma.ContactWhereInput {
    const where: Prisma.ContactWhereInput = { tenantId };

    if (filters.search) {
      const q = filters.search;
      where.OR = [
        { firstName: { contains: q, mode: 'insensitive' } },
        { lastName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { secondaryEmail: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q, mode: 'insensitive' } },
        { title: { contains: q, mode: 'insensitive' } },
        { department: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        {
          account: {
            is: { name: { contains: q, mode: 'insensitive' } },
          },
        },
      ];
    }

    if (filters.status?.length) {
      where.status = { in: filters.status };
    }
    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }
    if (filters.department) {
      where.department = {
        contains: filters.department,
        mode: 'insensitive',
      };
    }
    if (filters.country) {
      where.country = { contains: filters.country, mode: 'insensitive' };
    }
    if (filters.city) {
      where.city = { contains: filters.city, mode: 'insensitive' };
    }
    if (filters.emailOptOut !== undefined) {
      where.emailOptOut = filters.emailOptOut;
    }

    return where;
  }

  private buildOrderBy(
    sortBy: ContactSortField,
    sortOrder: SortOrder,
  ): Prisma.ContactOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private mapWriteData(input: Partial<CreateContactDto>) {
    return {
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.accountId !== undefined ? { accountId: input.accountId } : {}),
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.secondaryEmail !== undefined
        ? { secondaryEmail: input.secondaryEmail }
        : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.mobile !== undefined ? { mobile: input.mobile } : {}),
      ...(input.fax !== undefined ? { fax: input.fax } : {}),
      ...(input.website !== undefined ? { website: input.website } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.department !== undefined
        ? { department: input.department }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.emailOptOut !== undefined
        ? { emailOptOut: input.emailOptOut }
        : {}),
      ...(input.skypeId !== undefined ? { skypeId: input.skypeId } : {}),
      ...(input.twitter !== undefined ? { twitter: input.twitter } : {}),
      ...(input.country !== undefined ? { country: input.country } : {}),
      ...(input.building !== undefined ? { building: input.building } : {}),
      ...(input.street !== undefined ? { street: input.street } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.state !== undefined ? { state: input.state } : {}),
      ...(input.zipCode !== undefined ? { zipCode: input.zipCode } : {}),
      ...(input.coordinates !== undefined
        ? { coordinates: input.coordinates }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
    };
  }
}
