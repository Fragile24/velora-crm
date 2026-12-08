export const SUPPORTED_LOCALES = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', dir: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr' },
] as const;

export type SupportedLocaleCode = (typeof SUPPORTED_LOCALES)[number]['code'];

export const SUPPORTED_LOCALE_SET = new Set<string>(
  SUPPORTED_LOCALES.map((locale) => locale.code),
);

export const SUPPORTED_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'VND',
  'JPY',
  'CAD',
  'AUD',
  'SGD',
  'CHF',
  'BRL',
] as const;

export const SUPPORTED_CURRENCY_SET = new Set<string>(SUPPORTED_CURRENCIES);

export const SUPPORTED_DATE_FORMATS = [
  'YYYY-MM-DD',
  'MM/DD/YYYY',
  'DD/MM/YYYY',
  'DD MMM YYYY',
] as const;

export const SUPPORTED_DATE_FORMAT_SET = new Set<string>(
  SUPPORTED_DATE_FORMATS,
);

export const SUPPORTED_TIME_FORMATS = ['12h', '24h'] as const;

export const SUPPORTED_TIME_FORMAT_SET = new Set<string>(
  SUPPORTED_TIME_FORMATS,
);

export const SUPPORTED_WEEK_STARTS = [0, 1, 6] as const;

export const DEFAULT_INVITE_EXPIRY_DAYS = 7;
export const MIN_INVITE_EXPIRY_DAYS = 1;
export const MAX_INVITE_EXPIRY_DAYS = 30;
export const MAX_BULK_INVITE_EMAILS = 50;

export const AUDIT_ACTIONS = {
  ORG_SETTINGS_UPDATED: 'ORG_SETTINGS_UPDATED',
  INVITATION_CREATED: 'INVITATION_CREATED',
  INVITATION_RESENT: 'INVITATION_RESENT',
  INVITATION_REVOKED: 'INVITATION_REVOKED',
  INVITATION_ACCEPTED: 'INVITATION_ACCEPTED',
  MEMBER_ROLE_UPDATED: 'MEMBER_ROLE_UPDATED',
  MEMBER_PROFILE_UPDATED: 'MEMBER_PROFILE_UPDATED',
  MEMBER_STATUS_UPDATED: 'MEMBER_STATUS_UPDATED',
  MEMBER_REMOVED: 'MEMBER_REMOVED',
  OWNERSHIP_TRANSFERRED: 'OWNERSHIP_TRANSFERRED',
  ROLE_CREATED: 'ROLE_CREATED',
  ROLE_UPDATED: 'ROLE_UPDATED',
  ROLE_DELETED: 'ROLE_DELETED',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
