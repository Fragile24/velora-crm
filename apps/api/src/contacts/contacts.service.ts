import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import { MailService } from '../mail/mail.service.js';
import {
  MAX_MASS_EMAIL_RECIPIENTS,
  renderMassEmail,
  type MassEmailRecipient,
} from '../mail/mail-merge.js';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
  parseSortOrder,
} from '../common/pagination/pagination.util.js';
import {
  normalizeOptionalAvatarUrl,
  normalizeOptionalHttpUrl,
} from '../common/validation/url.util.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { ContactStatus, Prisma } from '../generated/prisma/client.js';
import { ContactsRepository } from './contacts.repository.js';
import {
  CONTACT_MASS_UPDATABLE_FIELDS,
  CONTACT_SORT_FIELDS,
  CONTACT_STATUSES,
  type ContactSortField,
} from './contacts.constants.js';
import { serializeContactsExport } from './contacts.export.js';
import type {
  BulkContactTargetDto,
  ExportContactsDto,
  MassDeleteContactsDto,
  MassEmailContactsDto,
  MassUpdateContactsDto,
  ResolvedBulkTarget,
} from './dto/contact-bulk.dto.js';
import {
  parseContactFilterParams,
  parseContactListQuery,
} from './dto/contact-query.dto.js';
import {
  type ContactResponseDto,
  type MassEmailResponseDto,
  toContactResponse,
} from './dto/contact-response.dto.js';
import type {
  CreateContactDto,
  UpdateContactDto,
} from './dto/create-contact.dto.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class ContactsService {
  constructor(
    private readonly contactsRepository: ContactsRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
    @Optional() private readonly mailService?: MailService,
  ) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<PaginatedResponse<ContactResponseDto>> {
    const query = parseContactListQuery(rawQuery);
    const { items, total } =
      await this.contactsRepository.findManyPaginated(query);
    return buildPaginatedResponse(
      items.map(toContactResponse),
      total,
      query.page,
      query.pageSize,
    );
  }

  async findOne(id: string): Promise<ContactResponseDto> {
    const contact = await this.contactsRepository.findById(id);
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }
    return toContactResponse(contact);
  }

  async create(input: CreateContactDto): Promise<ContactResponseDto> {
    const normalized = this.normalizeContactPayload(input, true);
    const run = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      if (tx) {
        await this.entitlements?.assertRecordCapacity(1, undefined, tx);
      } else {
        await this.entitlements?.assertRecordCapacity(1);
      }
      return tx
        ? this.contactsRepository.create(
            normalized as CreateContactDto,
            tx,
            tenantId,
          )
        : this.contactsRepository.create(normalized as CreateContactDto);
    };
    const contact =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('records', run)
        : await run();
    return toContactResponse(contact);
  }

  async update(
    id: string,
    input: UpdateContactDto,
  ): Promise<ContactResponseDto> {
    const normalized = this.normalizeContactPayload(input, false);
    const contact = await this.contactsRepository.update(id, normalized);
    return toContactResponse(contact);
  }

  remove(id: string) {
    return this.contactsRepository.remove(id);
  }

  async massUpdate(
    dto: MassUpdateContactsDto,
  ): Promise<{ updatedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);

    if (!CONTACT_MASS_UPDATABLE_FIELDS.includes(dto.field)) {
      throw new BadRequestException(
        `Field "${String(dto.field)}" is not allowed for mass update`,
      );
    }

    const patch: Prisma.ContactUncheckedUpdateManyInput = {};
    let ownerIdToVerify: string | null | undefined;

    switch (dto.field) {
      case 'status': {
        if (
          typeof dto.value !== 'string' ||
          !CONTACT_STATUSES.includes(dto.value as ContactStatus)
        ) {
          throw new BadRequestException('Invalid contact status value');
        }
        patch.status = dto.value as ContactStatus;
        break;
      }
      case 'emailOptOut': {
        if (typeof dto.value !== 'boolean') {
          throw new BadRequestException('emailOptOut must be a boolean');
        }
        patch.emailOptOut = dto.value;
        break;
      }
      case 'ownerId': {
        const ownerId = this.normalizeOptionalString(dto.value);
        patch.ownerId = ownerId ?? null;
        ownerIdToVerify = ownerId;
        break;
      }
      case 'department':
      case 'country':
      case 'city':
      case 'state': {
        patch[dto.field] = this.normalizeOptionalString(dto.value) ?? null;
        break;
      }
    }

    return this.contactsRepository.massUpdate(target, patch, ownerIdToVerify);
  }

  massDelete(dto: MassDeleteContactsDto): Promise<{ deletedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);
    return this.contactsRepository.massDelete(target);
  }

  async massEmail(
    dto: MassEmailContactsDto,
    actor?: ActiveActor,
  ): Promise<MassEmailResponseDto> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);
    if (typeof dto.subject !== 'string') {
      throw new BadRequestException('Email subject is required');
    }
    if (typeof dto.body !== 'string') {
      throw new BadRequestException('Email body is required');
    }
    const subject = dto.subject.replace(/[\r\n]+/g, ' ').trim();
    const body = dto.body.trim();

    if (!subject) {
      throw new BadRequestException('Email subject is required');
    }
    if (subject.length > 300) {
      throw new BadRequestException(
        'Email subject must be 300 characters or less',
      );
    }
    if (!body) {
      throw new BadRequestException('Email body is required');
    }
    if (body.length > 20_000) {
      throw new BadRequestException(
        'Email body must be 20,000 characters or less',
      );
    }

    if (
      this.mailService &&
      typeof this.mailService.isConfigured === 'function' &&
      !this.mailService.isConfigured()
    ) {
      throw new ServiceUnavailableException('Email delivery is not configured.');
    }
    const prepared = await this.contactsRepository.findForMassEmailAndRecordLog(
      target,
      subject,
      body,
      actor?.userId,
    );
    const recipients = ((prepared as { recipients?: MassEmailRecipient[] }).recipients ??
      []) as MassEmailRecipient[];
    if (recipients.length > MAX_MASS_EMAIL_RECIPIENTS) {
      throw new BadRequestException(
        `You can email at most ${MAX_MASS_EMAIL_RECIPIENTS} recipients at once. Narrow the selection and try again.`,
      );
    }

    const sentRecipients: MassEmailRecipient[] = [];
    let sendError: unknown = null;
    if (this.mailService && recipients.length > 0) {
      try {
        for (const recipient of recipients) {
          const renderedSubject = renderMassEmail(subject, recipient)
            .replace(/[\r\n]+/g, ' ')
            .trim();
          await this.mailService.sendMassEmail({
            to: recipient.email,
            subject: renderedSubject,
            text: renderMassEmail(body, recipient),
          });
          sentRecipients.push(recipient);
        }
      } catch (error) {
        sendError = error;
      }
    } else {
      sentRecipients.push(...recipients);
    }

    const preparedLog = prepared as {
      id?: string;
      recipientCount?: number;
      subject?: string;
      skippedOptOutCount?: number;
      skippedNoEmailCount?: number;
      createdAt?: Date;
    };
    const log =
      typeof this.contactsRepository.recordMassEmailLog === 'function'
        ? await this.contactsRepository.recordMassEmailLog({
            subject,
            body,
            recipientIds: sentRecipients.map((recipient) => recipient.id),
            skippedOptOutCount: preparedLog.skippedOptOutCount ?? 0,
            skippedNoEmailCount: preparedLog.skippedNoEmailCount ?? 0,
            sentById: actor?.userId ?? null,
          })
        : {
            id: preparedLog.id ?? '',
            subject: preparedLog.subject ?? subject,
            recipientCount:
              preparedLog.recipientCount ?? sentRecipients.length,
            skippedOptOutCount: preparedLog.skippedOptOutCount ?? 0,
            skippedNoEmailCount: preparedLog.skippedNoEmailCount ?? 0,
            createdAt: preparedLog.createdAt ?? new Date(),
          };

    if (sendError) {
      throw sendError;
    }

    return {
      logId: log.id,
      recipientCount: log.recipientCount,
      skippedOptOutCount: log.skippedOptOutCount,
      skippedNoEmailCount: log.skippedNoEmailCount,
      subject: log.subject,
      sentAt: log.createdAt,
    };
  }

  async exportContacts(dto: ExportContactsDto) {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const format = dto.format === 'json' ? 'json' : 'csv';
    const target: ResolvedBulkTarget = dto.selectAllMatching
      ? { filters: parseContactFilterParams(dto.filters, true) }
      : dto.ids !== undefined
        ? { ids: this.dedupeIds(dto.ids) }
        : { filters: parseContactFilterParams(dto.filters, true) };

    const sortBy: ContactSortField = CONTACT_SORT_FIELDS.includes(
      dto.sortBy as ContactSortField,
    )
      ? (dto.sortBy as ContactSortField)
      : 'createdAt';
    const sortOrder = parseSortOrder(dto.sortOrder);

    const contacts = await this.contactsRepository.findForExport(
      target,
      sortBy,
      sortOrder,
    );
    return serializeContactsExport(
      contacts.map(toContactResponse),
      format,
      dto.columns,
    );
  }

  private resolveBulkTarget(dto: BulkContactTargetDto): ResolvedBulkTarget {
    if (dto.selectAllMatching) {
      return { filters: parseContactFilterParams(dto.filters, true) };
    }
    const ids = this.dedupeIds(dto.ids ?? []);
    if (ids.length === 0) {
      throw new BadRequestException(
        'Select at least one contact or enable selectAllMatching',
      );
    }
    return { ids };
  }

  private dedupeIds(ids: unknown): string[] {
    if (!Array.isArray(ids)) {
      throw new BadRequestException('ids must be an array');
    }
    return [
      ...new Set(
        ids
          .map((id) => {
            if (typeof id !== 'string') {
              throw new BadRequestException('ids must be strings');
            }
            return id.trim();
          })
          .filter(Boolean),
      ),
    ];
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
  }

  private normalizeOptionalString(value: unknown): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value !== 'string') {
      throw new BadRequestException('Value must be a string');
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }

  private normalizeContactPayload(
    input: UpdateContactDto,
    requireCoreFields: boolean,
  ): UpdateContactDto {
    if (!this.isPlainObject(input)) {
      throw new BadRequestException('Request body must be an object');
    }
    if (
      input.emailOptOut !== undefined &&
      typeof input.emailOptOut !== 'boolean'
    ) {
      throw new BadRequestException('emailOptOut must be a boolean');
    }
    const firstName = this.normalizeOptionalString(input.firstName);
    const lastName = this.normalizeOptionalString(input.lastName);
    const email = this.normalizeOptionalString(input.email)?.toLowerCase();

    if (requireCoreFields) {
      if (!firstName) throw new BadRequestException('First Name is required');
      if (!lastName) throw new BadRequestException('Last Name is required');
      if (!email) throw new BadRequestException('Email is required');
    } else {
      if (input.firstName !== undefined && !firstName) {
        throw new BadRequestException('First Name cannot be empty');
      }
      if (input.lastName !== undefined && !lastName) {
        throw new BadRequestException('Last Name cannot be empty');
      }
      if (input.email !== undefined && !email) {
        throw new BadRequestException('Email cannot be empty');
      }
    }

    if (input.email !== undefined && !EMAIL_PATTERN.test(email ?? '')) {
      throw new BadRequestException('Email must be a valid email address');
    }

    const secondaryEmail =
      this.normalizeOptionalString(input.secondaryEmail)?.toLowerCase() ??
      (input.secondaryEmail === undefined ? undefined : null);

    if (secondaryEmail && !EMAIL_PATTERN.test(secondaryEmail)) {
      throw new BadRequestException(
        'Secondary Email must be a valid email address',
      );
    }

    if (
      input.status !== undefined &&
      !CONTACT_STATUSES.includes(input.status)
    ) {
      throw new BadRequestException('Invalid Contact Status');
    }

    return {
      ownerId: this.normalizeOptionalString(input.ownerId),
      accountId: this.normalizeOptionalString(input.accountId),
      firstName: firstName ?? undefined,
      lastName: lastName ?? undefined,
      avatarUrl: normalizeOptionalAvatarUrl(input.avatarUrl, 'Avatar URL'),
      email: email ?? undefined,
      secondaryEmail,
      phone: this.normalizeOptionalString(input.phone),
      mobile: this.normalizeOptionalString(input.mobile),
      fax: this.normalizeOptionalString(input.fax),
      website: normalizeOptionalHttpUrl(input.website, 'Website'),
      title: this.normalizeOptionalString(input.title),
      department: this.normalizeOptionalString(input.department),
      status: input.status,
      emailOptOut: input.emailOptOut,
      skypeId: this.normalizeOptionalString(input.skypeId),
      twitter: this.normalizeOptionalString(input.twitter),
      country: this.normalizeOptionalString(input.country),
      building: this.normalizeOptionalString(input.building),
      street: this.normalizeOptionalString(input.street),
      city: this.normalizeOptionalString(input.city),
      state: this.normalizeOptionalString(input.state),
      zipCode: this.normalizeOptionalString(input.zipCode),
      coordinates: this.normalizeOptionalString(input.coordinates),
      description: this.normalizeOptionalString(input.description),
    };
  }
}
