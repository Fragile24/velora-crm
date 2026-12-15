export const SUPPORTED_LOCALES = [
  { code: "en", name: "English", nativeName: "English", tag: "en-US", dir: "ltr" },
  {
    code: "vi",
    name: "Vietnamese",
    nativeName: "Tiếng Việt",
    tag: "vi-VN",
    dir: "ltr",
  },
] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]["code"];

export const SUPPORTED_CURRENCIES = [
  { value: "USD", label: "USD — US Dollar ($)" },
  { value: "EUR", label: "EUR — Euro (€)" },
  { value: "GBP", label: "GBP — British Pound (£)" },
  { value: "VND", label: "VND — Vietnamese Dong (₫)" },
  { value: "JPY", label: "JPY — Japanese Yen (¥)" },
  { value: "CAD", label: "CAD — Canadian Dollar (CA$)" },
  { value: "AUD", label: "AUD — Australian Dollar (A$)" },
  { value: "SGD", label: "SGD — Singapore Dollar (S$)" },
  { value: "CHF", label: "CHF — Swiss Franc (CHF)" },
  { value: "BRL", label: "BRL — Brazilian Real (R$)" },
] as const;

export const COMMON_TIMEZONES = [
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "America/New_York", label: "America/New_York (Eastern Time)" },
  { value: "America/Chicago", label: "America/Chicago (Central Time)" },
  { value: "America/Denver", label: "America/Denver (Mountain Time)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (Pacific Time)" },
  { value: "America/Sao_Paulo", label: "America/Sao_Paulo (Brasília)" },
  { value: "Europe/London", label: "Europe/London (GMT/BST)" },
  { value: "Europe/Paris", label: "Europe/Paris (CET/CEST)" },
  { value: "Europe/Berlin", label: "Europe/Berlin (CET/CEST)" },
  { value: "Asia/Ho_Chi_Minh", label: "Asia/Ho_Chi_Minh (Indochina Time)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT)" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo (JST)" },
  { value: "Asia/Seoul", label: "Asia/Seoul (KST)" },
  { value: "Australia/Sydney", label: "Australia/Sydney (AEST/AEDT)" },
] as const;

export const DATE_FORMAT_OPTIONS = [
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD (2026-12-08)" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY (12/08/2026)" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY (08/12/2026)" },
  { value: "DD MMM YYYY", label: "DD MMM YYYY (08 Dec 2026)" },
] as const;

export const TIME_FORMAT_OPTIONS = [
  { value: "24h", label: "24-hour (14:30)" },
  { value: "12h", label: "12-hour (2:30 PM)" },
] as const;

export const WEEK_START_OPTIONS = [
  { value: "1", label: "Monday" },
  { value: "0", label: "Sunday" },
  { value: "6", label: "Saturday" },
] as const;

export const FISCAL_MONTH_OPTIONS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
] as const;

const CURRENCY_LABELS_VI: Record<string, string> = {
  USD: "USD — Đô la Mỹ ($)",
  EUR: "EUR — Euro (€)",
  GBP: "GBP — Bảng Anh (£)",
  VND: "VND — Đồng Việt Nam (₫)",
  JPY: "JPY — Yên Nhật (¥)",
  CAD: "CAD — Đô la Canada (CA$)",
  AUD: "AUD — Đô la Úc (A$)",
  SGD: "SGD — Đô la Singapore (S$)",
  CHF: "CHF — Franc Thụy Sĩ (CHF)",
  BRL: "BRL — Real Brazil (R$)",
};

const TIMEZONE_LABELS_VI: Record<string, string> = {
  UTC: "UTC (Giờ phối hợp quốc tế)",
  "America/New_York": "America/New_York (Giờ miền Đông Hoa Kỳ)",
  "America/Chicago": "America/Chicago (Giờ miền Trung Hoa Kỳ)",
  "America/Denver": "America/Denver (Giờ miền Núi Hoa Kỳ)",
  "America/Los_Angeles": "America/Los_Angeles (Giờ Thái Bình Dương)",
  "America/Sao_Paulo": "America/Sao_Paulo (Brasília)",
  "Europe/London": "Europe/London (GMT/BST)",
  "Europe/Paris": "Europe/Paris (CET/CEST)",
  "Europe/Berlin": "Europe/Berlin (CET/CEST)",
  "Asia/Ho_Chi_Minh": "Asia/Ho_Chi_Minh (Giờ Đông Dương)",
  "Asia/Singapore": "Asia/Singapore (SGT)",
  "Asia/Tokyo": "Asia/Tokyo (JST)",
  "Asia/Seoul": "Asia/Seoul (KST)",
  "Australia/Sydney": "Australia/Sydney (AEST/AEDT)",
};

const TIME_FORMAT_LABELS_VI: Record<string, string> = {
  "24h": "24 giờ (14:30)",
  "12h": "12 giờ (2:30 CH)",
};

const WEEK_START_LABELS_VI: Record<string, string> = {
  "1": "Thứ Hai",
  "0": "Chủ Nhật",
  "6": "Thứ Bảy",
};

const FISCAL_MONTH_LABELS_VI: Record<string, string> = {
  "1": "Tháng 1",
  "2": "Tháng 2",
  "3": "Tháng 3",
  "4": "Tháng 4",
  "5": "Tháng 5",
  "6": "Tháng 6",
  "7": "Tháng 7",
  "8": "Tháng 8",
  "9": "Tháng 9",
  "10": "Tháng 10",
  "11": "Tháng 11",
  "12": "Tháng 12",
};

export function getLocalizedCurrencyOptions(
  locale: LocaleCode,
): { value: string; label: string }[] {
  return SUPPORTED_CURRENCIES.map((item) => ({
    value: item.value,
    label:
      locale === "vi"
        ? (CURRENCY_LABELS_VI[item.value] ?? item.label)
        : item.label,
  }));
}

export function getLocalizedTimezoneOptions(
  locale: LocaleCode,
): { value: string; label: string }[] {
  return COMMON_TIMEZONES.map((item) => ({
    value: item.value,
    label:
      locale === "vi"
        ? (TIMEZONE_LABELS_VI[item.value] ?? item.label)
        : item.label,
  }));
}

export function getLocalizedTimeFormatOptions(
  locale: LocaleCode,
): { value: string; label: string }[] {
  return TIME_FORMAT_OPTIONS.map((item) => ({
    value: item.value,
    label:
      locale === "vi"
        ? (TIME_FORMAT_LABELS_VI[item.value] ?? item.label)
        : item.label,
  }));
}

export function getLocalizedWeekStartOptions(
  locale: LocaleCode,
): { value: string; label: string }[] {
  return WEEK_START_OPTIONS.map((item) => ({
    value: item.value,
    label:
      locale === "vi"
        ? (WEEK_START_LABELS_VI[item.value] ?? item.label)
        : item.label,
  }));
}

export function getLocalizedFiscalMonthOptions(
  locale: LocaleCode,
): { value: string; label: string }[] {
  return FISCAL_MONTH_OPTIONS.map((item) => ({
    value: item.value,
    label:
      locale === "vi"
        ? (FISCAL_MONTH_LABELS_VI[item.value] ?? item.label)
        : item.label,
  }));
}

export function isSupportedLocale(code: string | null | undefined): code is LocaleCode {
  return SUPPORTED_LOCALES.some((locale) => locale.code === code);
}

export function getLocaleTag(code: LocaleCode): string {
  return SUPPORTED_LOCALES.find((l) => l.code === code)?.tag ?? "en-US";
}

export function formatOrgDate(
  value: Date | string,
  options: {
    locale: LocaleCode;
    timezone?: string;
    dateFormat?: string;
    includeTime?: boolean;
    timeFormat?: string;
  },
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  const tag = getLocaleTag(options.locale);
  const timeZone = options.timezone || "UTC";

  try {
    const parts = new Intl.DateTimeFormat(tag, {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      ...(options.includeTime
        ? {
            hour: "2-digit",
            minute: "2-digit",
            hour12: options.timeFormat === "12h",
          }
        : {}),
    }).formatToParts(date);

    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const year = map.year ?? "";
    const month = map.month ?? "";
    const day = map.day ?? "";

    let dateStr: string;
    if (options.dateFormat === "MM/DD/YYYY") {
      dateStr = `${month}/${day}/${year}`;
    } else if (options.dateFormat === "DD/MM/YYYY") {
      dateStr = `${day}/${month}/${year}`;
    } else if (options.dateFormat === "DD MMM YYYY") {
      const monthShort = new Intl.DateTimeFormat(tag, {
        timeZone,
        month: "short",
      }).format(date);
      dateStr = `${day} ${monthShort} ${year}`;
    } else {
      dateStr = `${year}-${month}-${day}`;
    }

    if (!options.includeTime) return dateStr;

    const hour = map.hour ?? "00";
    const minute = map.minute ?? "00";
    const dayPeriod = map.dayPeriod ? ` ${map.dayPeriod}` : "";
    return `${dateStr}, ${hour}:${minute}${dayPeriod}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatOrgCurrency(
  amount: number,
  currency: string,
  locale: LocaleCode,
): string {
  const tag = getLocaleTag(locale);
  try {
    return new Intl.NumberFormat(tag, {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "VND" || currency === "JPY" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
