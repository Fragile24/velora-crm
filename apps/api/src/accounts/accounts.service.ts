import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
  parseSortOrder,
} from '../common/pagination/pagination.util.js';
import {
  normalizeOptionalAvatarUrl,
  normalizeOptionalHttpUrl,
} from '../common/validation/url.util.js';
import type { AccountType, Prisma } from '../generated/prisma/client.js';
import { AccountsRepository } from './accounts.repository.js';
import {
  ACCOUNT_MASS_UPDATABLE_FIELDS,
  ACCOUNT_SORT_FIELDS,
  ACCOUNT_TYPES,
  type AccountSortField,
} from './accounts.constants.js';
import { serializeAccountsExport } from './accounts.export.js';
import type {
  BulkAccountTargetDto,
  ExportAccountsDto,
  MassDeleteAccountsDto,
  MassUpdateAccountsDto,
  ResolvedBulkTarget,
} from './dto/account-bulk.dto.js';
import {
  parseAccountFilterParams,
  parseAccountListQuery,
} from './dto/account-query.dto.js';
import {
  type AccountResponseDto,
  toAccountResponse,
} from './dto/account-response.dto.js';
import type {
  CreateAccountDto,
  UpdateAccountDto,
} from './dto/create-account.dto.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class AccountsService {
  constructor(
    private readonly accountsRepository: AccountsRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
  ) {}

  async findAll(
    rawQuery: Record<string, string | string[] | undefined>,
  ): Promise<PaginatedResponse<AccountResponseDto>> {
    const query = parseAccountListQuery(rawQuery);
    const { items, total } =
      await this.accountsRepository.findManyPaginated(query);
    return buildPaginatedResponse(
      items.map(toAccountResponse),
      total,
      query.page,
      query.pageSize,
    );
  }

  async findOne(id: string): Promise<AccountResponseDto> {
    const account = await this.accountsRepository.findById(id);
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    return toAccountResponse(account);
  }

  async create(input: CreateAccountDto): Promise<AccountResponseDto> {
    const normalized = this.normalizeAccountPayload(input, true);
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
        ? this.accountsRepository.create(
            normalized as CreateAccountDto,
            tx,
            tenantId,
          )
        : this.accountsRepository.create(normalized as CreateAccountDto);
    };
    const account =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('records', run)
        : await run();
    return toAccountResponse(account);
  }

  async update(
    id: string,
    input: UpdateAccountDto,
  ): Promise<AccountResponseDto> {
    const normalized = this.normalizeAccountPayload(input, false);
    const account = await this.accountsRepository.update(id, normalized);
    return toAccountResponse(account);
  }

  remove(id: string) {
    return this.accountsRepository.remove(id);
  }

  async massUpdate(
    dto: MassUpdateAccountsDto,
  ): Promise<{ updatedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);

    if (!ACCOUNT_MASS_UPDATABLE_FIELDS.includes(dto.field)) {
      throw new BadRequestException(
        `Field "${String(dto.field)}" is not allowed for mass update`,
      );
    }

    const patch: Prisma.AccountUncheckedUpdateManyInput = {};
    let ownerIdToVerify: string | null | undefined;

    switch (dto.field) {
      case 'type': {
        if (
          typeof dto.value !== 'string' ||
          !ACCOUNT_TYPES.includes(dto.value as AccountType)
        ) {
          throw new BadRequestException('Invalid account type value');
        }
        patch.type = dto.value as AccountType;
        break;
      }
      case 'ownerId': {
        const ownerId = this.normalizeOptionalString(dto.value);
        patch.ownerId = ownerId ?? null;
        ownerIdToVerify = ownerId;
        break;
      }
      case 'industry':
      case 'country':
      case 'city':
      case 'state': {
        patch[dto.field] = this.normalizeOptionalString(dto.value) ?? null;
        break;
      }
    }

    return this.accountsRepository.massUpdate(target, patch, ownerIdToVerify);
  }

  massDelete(dto: MassDeleteAccountsDto): Promise<{ deletedCount: number }> {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const target = this.resolveBulkTarget(dto);
    return this.accountsRepository.massDelete(target);
  }

  async exportAccounts(dto: ExportAccountsDto) {
    if (!this.isPlainObject(dto)) {
      throw new BadRequestException('Request body must be an object');
    }
    const format = dto.format === 'json' ? 'json' : 'csv';
    const target: ResolvedBulkTarget = dto.selectAllMatching
      ? { filters: parseAccountFilterParams(dto.filters, true) }
      : dto.ids !== undefined
        ? { ids: this.dedupeIds(dto.ids) }
        : { filters: parseAccountFilterParams(dto.filters, true) };

    const sortBy: AccountSortField = ACCOUNT_SORT_FIELDS.includes(
      dto.sortBy as AccountSortField,
    )
      ? (dto.sortBy as AccountSortField)
      : 'createdAt';
    const sortOrder = parseSortOrder(dto.sortOrder);

    const accounts = await this.accountsRepository.findForExport(
      target,
      sortBy,
      sortOrder,
    );
    return serializeAccountsExport(
      accounts.map(toAccountResponse),
      format,
      dto.columns,
    );
  }

  private resolveBulkTarget(dto: BulkAccountTargetDto): ResolvedBulkTarget {
    if (dto.selectAllMatching) {
      return { filters: parseAccountFilterParams(dto.filters, true) };
    }
    const ids = this.dedupeIds(dto.ids ?? []);
    if (ids.length === 0) {
      throw new BadRequestException(
        'Select at least one account or enable selectAllMatching',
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

  private normalizeOptionalNumber(
    value: unknown,
    fieldName: string,
    integerOnly = false,
  ): number | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    let parsed: number;
    if (typeof value === 'number') {
      parsed = value;
    } else if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) {
        throw new BadRequestException(
          `${fieldName} must be a non-negative number`,
        );
      }
      parsed = Number(trimmed);
    } else {
      throw new BadRequestException(`${fieldName} must be a non-negative number`);
    }
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new BadRequestException(
        `${fieldName} must be a non-negative number`,
      );
    }
    const normalized = integerOnly ? Math.round(parsed) : parsed;
    if (integerOnly && normalized > 2_147_483_647) {
      throw new BadRequestException(`${fieldName} is out of range`);
    }
    if (!integerOnly && normalized > 9_999_999_999_999.99) {
      throw new BadRequestException(`${fieldName} is out of range`);
    }
    return normalized;
  }

  private normalizeAccountPayload(
    input: UpdateAccountDto,
    requireCoreFields: boolean,
  ): UpdateAccountDto {
    if (!this.isPlainObject(input)) {
      throw new BadRequestException('Request body must be an object');
    }
    const name = this.normalizeOptionalString(input.name);

    if (requireCoreFields) {
      if (!name) throw new BadRequestException('Account Name is required');
    } else if (input.name !== undefined && !name) {
      throw new BadRequestException('Account Name cannot be empty');
    }

    if (input.type !== undefined && !ACCOUNT_TYPES.includes(input.type)) {
      throw new BadRequestException('Invalid Account Type');
    }

    const emailValue = this.normalizeOptionalString(input.email);
    const email = emailValue === null ? null : emailValue?.toLowerCase();
    if (input.email !== undefined && email && !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('Email must be a valid email address');
    }

    const domainValue = this.normalizeOptionalString(input.domain);

    return {
      ownerId: this.normalizeOptionalString(input.ownerId),
      name: name ?? undefined,
      avatarUrl: normalizeOptionalAvatarUrl(input.avatarUrl, 'Avatar URL'),
      domain: domainValue === null ? null : domainValue?.toLowerCase(),
      type: input.type,
      industry: this.normalizeOptionalString(input.industry),
      email,
      phone: this.normalizeOptionalString(input.phone),
      fax: this.normalizeOptionalString(input.fax),
      website: normalizeOptionalHttpUrl(input.website, 'Website'),
      noOfEmployees: this.normalizeOptionalNumber(
        input.noOfEmployees,
        'No. of Employees',
        true,
      ),
      annualRevenue: this.normalizeOptionalNumber(
        input.annualRevenue,
        'Annual Revenue',
        false,
      ),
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
