import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { AuthUserDto } from '../auth/dto/auth.dto.js';
import { PrismaService } from '../database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

export const SITE_RELEASE_SETTING_KEY = 'site_release';
export const SITE_NOT_RELEASED_CODE = 'SITE_NOT_RELEASED';
const CACHE_TTL_MS = 10_000;

export function siteNotReleasedException(): ServiceUnavailableException {
  return new ServiceUnavailableException({
    statusCode: 503,
    code: SITE_NOT_RELEASED_CODE,
    message: 'Velora CRM is launching soon. Check back shortly.',
  });
}

export interface PublicSiteReleaseStatusDto {
  isReleased: boolean;
  titleEn: string;
  titleVi: string;
  messageEn: string;
  messageVi: string;
  launchDate: string | null;
  updatedAt: string | null;
}

export interface AdminSiteReleaseStatusDto extends PublicSiteReleaseStatusDto {
  updatedByEmail: string | null;
  persisted: boolean;
}

export interface UpdateSiteReleaseDto {
  isReleased?: boolean;
  titleEn?: string;
  titleVi?: string;
  messageEn?: string;
  messageVi?: string;
  launchDate?: string | null;
}

interface StoredReleasePayload {
  isReleased: boolean;
  titleEn: string;
  titleVi: string;
  messageEn: string;
  messageVi: string;
  launchDate: string | null;
}

const DEFAULTS: Omit<StoredReleasePayload, 'isReleased'> = {
  titleEn: 'Velora CRM is coming soon',
  titleVi: 'Velora CRM sắp ra mắt',
  messageEn:
    'We are putting the final touches on the workspace. Check back soon.',
  messageVi:
    'Chúng tôi đang hoàn thiện những bước cuối cùng cho không gian làm việc. Hẹn sớm gặp lại bạn.',
  launchDate: null,
};

function readDefaultReleasedFromEnv(): boolean {
  const raw = process.env.SITE_RELEASED?.trim().toLowerCase();
  return raw === 'true' || raw === '1' || raw === 'yes';
}

function asNonEmptyString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : fallback;
}

function parseStoredValue(
  raw: unknown,
  defaultReleased: boolean,
): StoredReleasePayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { isReleased: defaultReleased, ...DEFAULTS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    isReleased:
      typeof obj.isReleased === 'boolean' ? obj.isReleased : defaultReleased,
    titleEn: asNonEmptyString(obj.titleEn, DEFAULTS.titleEn),
    titleVi: asNonEmptyString(obj.titleVi, DEFAULTS.titleVi),
    messageEn: asNonEmptyString(obj.messageEn, DEFAULTS.messageEn),
    messageVi: asNonEmptyString(obj.messageVi, DEFAULTS.messageVi),
    launchDate:
      typeof obj.launchDate === 'string' && obj.launchDate.trim().length > 0
        ? obj.launchDate.trim()
        : null,
  };
}

@Injectable()
export class PlatformLaunchService {
  private readonly logger = new Logger(PlatformLaunchService.name);
  private cache: { value: AdminSiteReleaseStatusDto; expiresAt: number } | null =
    null;
  private memoryFallback: AdminSiteReleaseStatusDto | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async isSiteReleased(): Promise<boolean> {
    const status = await this.getAdminStatus();
    return status.isReleased;
  }

  async getPublicStatus(): Promise<PublicSiteReleaseStatusDto> {
    const full = await this.getAdminStatus();
    return {
      isReleased: full.isReleased,
      titleEn: full.titleEn,
      titleVi: full.titleVi,
      messageEn: full.messageEn,
      messageVi: full.messageVi,
      launchDate: full.launchDate,
      updatedAt: full.updatedAt,
    };
  }

  async getAdminStatus(): Promise<AdminSiteReleaseStatusDto> {
    const now = Date.now();
    if (this.cache && this.cache.expiresAt > now) {
      return this.cache.value;
    }

    const envDefault = readDefaultReleasedFromEnv();

    try {
      const row = await this.prisma.platformSetting.findUnique({
        where: { key: SITE_RELEASE_SETTING_KEY },
      });
      const payload = parseStoredValue(row?.value, envDefault);
      const result: AdminSiteReleaseStatusDto = {
        ...payload,
        updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
        updatedByEmail: row?.updatedByMail ?? null,
        persisted: true,
      };
      this.cache = { value: result, expiresAt: now + CACHE_TTL_MS };
      return result;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'P2021') {
        this.logger.warn(
          'Table "platform_settings" is not migrated yet; using in-memory / SITE_RELEASED fallback.',
        );
        const fallback: AdminSiteReleaseStatusDto = this.memoryFallback ?? {
          isReleased: envDefault,
          ...DEFAULTS,
          updatedAt: null,
          updatedByEmail: null,
          persisted: false,
        };
        this.cache = { value: fallback, expiresAt: now + CACHE_TTL_MS };
        return fallback;
      }

      this.logger.error(
        'Failed to read platform site release status from database',
        error instanceof Error ? error.stack : undefined,
      );
      if (this.cache?.value) {
        return this.cache.value;
      }
      if (this.memoryFallback) {
        return this.memoryFallback;
      }
      return {
        isReleased: readDefaultReleasedFromEnv(),
        ...DEFAULTS,
        updatedAt: null,
        updatedByEmail: null,
        persisted: false,
      };
    }
  }

  async updateStatus(
    rawInput: UpdateSiteReleaseDto,
    admin: AuthUserDto,
  ): Promise<AdminSiteReleaseStatusDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as UpdateSiteReleaseDto);
    const envDefault = readDefaultReleasedFromEnv();
    let current: AdminSiteReleaseStatusDto;
    try {
      const row = await this.prisma.platformSetting.findUnique({
        where: { key: SITE_RELEASE_SETTING_KEY },
      });
      current = {
        ...parseStoredValue(row?.value, envDefault),
        updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
        updatedByEmail: row?.updatedByMail ?? null,
        persisted: true,
      };
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'P2021') {
        throw error;
      }
      current = this.memoryFallback ?? {
        isReleased: envDefault,
        ...DEFAULTS,
        updatedAt: null,
        updatedByEmail: null,
        persisted: false,
      };
    }

    const titleEn =
      typeof input.titleEn === 'string'
        ? input.titleEn.trim()
        : input.titleEn === undefined
          ? current.titleEn
          : '';
    const titleVi =
      typeof input.titleVi === 'string'
        ? input.titleVi.trim()
        : input.titleVi === undefined
          ? current.titleVi
          : '';
    const messageEn =
      typeof input.messageEn === 'string'
        ? input.messageEn.trim()
        : input.messageEn === undefined
          ? current.messageEn
          : '';
    const messageVi =
      typeof input.messageVi === 'string'
        ? input.messageVi.trim()
        : input.messageVi === undefined
          ? current.messageVi
          : '';

    if (!titleEn || titleEn.length > 140 || !titleVi || titleVi.length > 140) {
      throw new BadRequestException(
        'Headline must be between 1 and 140 characters',
      );
    }
    if (
      !messageEn ||
      messageEn.length > 600 ||
      !messageVi ||
      messageVi.length > 600
    ) {
      throw new BadRequestException(
        'Message must be between 1 and 600 characters',
      );
    }

    let launchDate = current.launchDate;
    if (input.launchDate !== undefined) {
      if (input.launchDate !== null && typeof input.launchDate !== 'string') {
        throw new BadRequestException('Invalid launch date');
      }
      if (input.launchDate === null || input.launchDate.trim() === '') {
        launchDate = null;
      } else {
        const parsed = new Date(input.launchDate);
        if (Number.isNaN(parsed.getTime())) {
          throw new BadRequestException('Invalid launch date');
        }
        launchDate = parsed.toISOString();
      }
    }

    const nextPayload: StoredReleasePayload = {
      isReleased:
        typeof input.isReleased === 'boolean'
          ? input.isReleased
          : current.isReleased,
      titleEn,
      titleVi,
      messageEn,
      messageVi,
      launchDate,
    };

    const nowIso = new Date().toISOString();
    const jsonValue: Prisma.InputJsonObject = {
      isReleased: nextPayload.isReleased,
      titleEn: nextPayload.titleEn,
      titleVi: nextPayload.titleVi,
      messageEn: nextPayload.messageEn,
      messageVi: nextPayload.messageVi,
      launchDate: nextPayload.launchDate,
    };

    try {
      const saved = await this.prisma.platformSetting.upsert({
        where: { key: SITE_RELEASE_SETTING_KEY },
        create: {
          key: SITE_RELEASE_SETTING_KEY,
          value: jsonValue,
          updatedById: admin.id,
          updatedByMail: admin.email,
        },
        update: {
          value: jsonValue,
          updatedById: admin.id,
          updatedByMail: admin.email,
        },
      });

      const result: AdminSiteReleaseStatusDto = {
        ...nextPayload,
        updatedAt: saved.updatedAt.toISOString(),
        updatedByEmail: saved.updatedByMail ?? admin.email,
        persisted: true,
      };
      this.memoryFallback = result;
      this.cache = { value: result, expiresAt: Date.now() + CACHE_TTL_MS };
      return result;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'P2021') {
        const fallback: AdminSiteReleaseStatusDto = {
          ...nextPayload,
          updatedAt: nowIso,
          updatedByEmail: admin.email,
          persisted: false,
        };
        this.memoryFallback = fallback;
        this.cache = { value: fallback, expiresAt: Date.now() + CACHE_TTL_MS };
        return fallback;
      }
      throw error;
    }
  }

  clearCache(): void {
    this.cache = null;
  }
}
