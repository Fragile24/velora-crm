import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, TenantPlan } from '../generated/prisma/client.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { AuditLogListResponseDto } from './dto/audit-log.dto.js';
import type {
  OrganizationSettingsResponseDto,
  UpdateOrganizationSettingsDto,
  UpdateUserPreferencesDto,
} from './dto/organization-settings.dto.js';
import {
  AUDIT_ACTIONS,
  isValidTimezone,
  SUPPORTED_CURRENCY_SET,
  SUPPORTED_DATE_FORMAT_SET,
  SUPPORTED_LOCALE_SET,
  SUPPORTED_TIME_FORMAT_SET,
  SUPPORTED_WEEK_STARTS,
} from './organization.constants.js';
import { OrganizationRepository } from './organization.repository.js';

const VALID_PLANS = new Set<TenantPlan>(['FREE', 'PRO', 'ENTERPRISE']);

@Injectable()
export class OrganizationSettingsService {
  constructor(private readonly repository: OrganizationRepository) {}

  async getSettings(
    tenantId: string,
  ): Promise<OrganizationSettingsResponseDto> {
    const { tenant, stats } =
      await this.repository.getOrganizationWithStats(tenantId);
    if (!tenant) {
      throw new NotFoundException('Organization not found');
    }

    return {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      plan: tenant.plan,
      status: tenant.status,
      defaultLocale: tenant.defaultLocale,
      timezone: tenant.timezone,
      defaultCurrency: tenant.defaultCurrency,
      dateFormat: tenant.dateFormat,
      timeFormat: tenant.timeFormat,
      weekStartsOn: tenant.weekStartsOn,
      fiscalYearStartMonth: tenant.fiscalYearStartMonth,
      website: tenant.website,
      phone: tenant.phone,
      industry: tenant.industry,
      description: tenant.description,
      stats,
      createdAt: tenant.createdAt,
      updatedAt: tenant.updatedAt,
    };
  }

  async updateSettings(
    tenantId: string,
    input: UpdateOrganizationSettingsDto,
    actor?: ActiveActor,
  ): Promise<OrganizationSettingsResponseDto> {
    const data: Prisma.TenantUpdateInput = {};
    const changedFields: string[] = [];

    if (input.name !== undefined) {
      const name = input.name.trim();
      if (!name || name.length > 120) {
        throw new BadRequestException(
          'Organization name must be between 1 and 120 characters',
        );
      }
      data.name = name;
      changedFields.push('name');
    }

    if (input.plan !== undefined) {
      if (!VALID_PLANS.has(input.plan)) {
        throw new BadRequestException(`Unsupported plan "${input.plan}"`);
      }
      data.plan = input.plan;
      changedFields.push('plan');
    }

    if (input.defaultLocale !== undefined) {
      const locale = input.defaultLocale.trim().toLowerCase();
      if (!SUPPORTED_LOCALE_SET.has(locale)) {
        throw new BadRequestException(`Unsupported language "${locale}"`);
      }
      data.defaultLocale = locale;
      changedFields.push('defaultLocale');
    }

    if (input.timezone !== undefined) {
      const timezone = input.timezone.trim();
      if (!timezone || !isValidTimezone(timezone)) {
        throw new BadRequestException(`Invalid IANA timezone "${timezone}"`);
      }
      data.timezone = timezone;
      changedFields.push('timezone');
    }

    if (input.defaultCurrency !== undefined) {
      const currency = input.defaultCurrency.trim().toUpperCase();
      if (!SUPPORTED_CURRENCY_SET.has(currency)) {
        throw new BadRequestException(`Unsupported currency "${currency}"`);
      }
      data.defaultCurrency = currency;
      changedFields.push('defaultCurrency');
    }

    if (input.dateFormat !== undefined) {
      if (!SUPPORTED_DATE_FORMAT_SET.has(input.dateFormat)) {
        throw new BadRequestException(
          `Unsupported date format "${input.dateFormat}"`,
        );
      }
      data.dateFormat = input.dateFormat;
      changedFields.push('dateFormat');
    }

    if (input.timeFormat !== undefined) {
      if (!SUPPORTED_TIME_FORMAT_SET.has(input.timeFormat)) {
        throw new BadRequestException(
          `Unsupported time format "${input.timeFormat}"`,
        );
      }
      data.timeFormat = input.timeFormat;
      changedFields.push('timeFormat');
    }

    if (input.weekStartsOn !== undefined) {
      if (
        !SUPPORTED_WEEK_STARTS.includes(
          input.weekStartsOn as (typeof SUPPORTED_WEEK_STARTS)[number],
        )
      ) {
        throw new BadRequestException(
          'weekStartsOn must be 0 (Sunday), 1 (Monday), or 6 (Saturday)',
        );
      }
      data.weekStartsOn = input.weekStartsOn;
      changedFields.push('weekStartsOn');
    }

    if (input.fiscalYearStartMonth !== undefined) {
      if (
        !Number.isInteger(input.fiscalYearStartMonth) ||
        input.fiscalYearStartMonth < 1 ||
        input.fiscalYearStartMonth > 12
      ) {
        throw new BadRequestException(
          'fiscalYearStartMonth must be an integer between 1 and 12',
        );
      }
      data.fiscalYearStartMonth = input.fiscalYearStartMonth;
      changedFields.push('fiscalYearStartMonth');
    }

    if (input.website !== undefined) {
      data.website = input.website?.trim() || null;
      changedFields.push('website');
    }

    if (input.phone !== undefined) {
      data.phone = input.phone?.trim() || null;
      changedFields.push('phone');
    }

    if (input.industry !== undefined) {
      data.industry = input.industry?.trim() || null;
      changedFields.push('industry');
    }

    if (input.description !== undefined) {
      data.description = input.description?.trim() || null;
      changedFields.push('description');
    }

    if (changedFields.length === 0) {
      return this.getSettings(tenantId);
    }

    await this.repository.updateTenantSettings(tenantId, data, {
      actorId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.ORG_SETTINGS_UPDATED,
      targetType: 'ORGANIZATION',
      targetId: tenantId,
      targetLabel: typeof data.name === 'string' ? data.name : undefined,
      metadata: { changedFields },
    });

    return this.getSettings(tenantId);
  }

  async updateMyPreferences(
    actor: ActiveActor,
    input: UpdateUserPreferencesDto,
  ): Promise<{ userId: string; preferredLocale: string | null }> {
    let normalizedLocale: string | null = null;
    if (input.preferredLocale !== null && input.preferredLocale !== '') {
      const code = input.preferredLocale.trim().toLowerCase();
      if (!SUPPORTED_LOCALE_SET.has(code)) {
        throw new BadRequestException(`Unsupported language "${code}"`);
      }
      normalizedLocale = code;
    }

    const updated = await this.repository.updateUserPreferredLocale(
      actor.userId,
      normalizedLocale,
    );
    return {
      userId: updated.id,
      preferredLocale: updated.preferredLocale,
    };
  }

  async listAuditLogs(query: {
    action?: string;
    limit?: string;
  }): Promise<AuditLogListResponseDto> {
    const parsedLimit = query.limit ? Number.parseInt(query.limit, 10) : 50;
    const limit = Number.isFinite(parsedLimit) ? parsedLimit : 50;
    const action = query.action?.trim() || undefined;

    const { items, total } = await this.repository.listAuditLogs({
      action,
      limit,
    });

    return {
      total,
      items: items.map((entry) => ({
        id: entry.id,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        targetLabel: entry.targetLabel,
        metadata:
          entry.metadata &&
          typeof entry.metadata === 'object' &&
          !Array.isArray(entry.metadata)
            ? (entry.metadata as Record<string, unknown>)
            : null,
        actor: entry.actor
          ? {
              id: entry.actor.id,
              name: entry.actor.name,
              email: entry.actor.email,
            }
          : null,
        createdAt: entry.createdAt,
      })),
    };
  }
}
