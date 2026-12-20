export type JsonObject = Record<string, unknown>;

export function asObject(value: unknown): JsonObject {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

export function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function asBoolean(value: unknown): boolean {
  return value === true || value === 'true';
}

export interface BankRelayPayload {
  transactionId: string | null;
  accountNumber: string | null;
  amount: number | null;
  transferType: string | null;
  content: string;
  description: string;
  text: string;
  raw: JsonObject;
}

export function parseBankRelayPayload(
  rawBody: string,
): BankRelayPayload | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return null;
  }
  const object = asObject(parsed);
  const rawId =
    typeof object.transactionId === 'number'
      ? String(object.transactionId)
      : asString(object.transactionId);
  const content = asString(object.content) ?? '';
  const description = asString(object.description) ?? '';
  const text = asString(object.text) ?? '';
  if (!content && !description && !text) return null;

  return {
    transactionId: rawId,
    accountNumber: asString(object.accountNumber),
    amount: asNumber(object.amount),
    transferType: asString(object.transferType),
    content,
    description,
    text,
    raw: object,
  };
}

/**
 * Extracts a Velora payment reference (`VL` + 10 hex chars) from bank
 * transfer narration fields. Bank memos may add extra words or drop spaces.
 */
export function extractBankPaymentReference(
  ...fields: Array<string | null | undefined>
): string | null {
  const haystack = fields.filter(Boolean).join(' ');
  const matches = haystack.match(/VL[0-9A-F]{10}/gi);
  return matches?.[0] ? matches[0].toUpperCase() : null;
}

export function normalizeBankAccountNumber(
  accountNumber: string | null | undefined,
): string {
  return (accountNumber ?? '').replace(/\s+/g, '');
}

/** Reads a positive VND amount from a Vietnamese bank notification text. */
export function parseVndAmountFromText(text: string): number | null {
  const plus = /(?:^|[\s:])\+\s*([0-9][0-9.,]*)\s*(?:VND|VNĐ|đ)/i.exec(text);
  const generic = /(?:^|[\s:])([0-9][0-9.,]*)\s*(?:VND|VNĐ|đ)/i.exec(text);
  const raw = (plus ?? generic)?.[1];
  if (!raw) return null;
  // Strip trailing .00 or ,00 decimal cents (VND has no minor unit) before
  // removing thousands separators so "690000.00 VND" parses as 690000.
  const withoutZeroDecimals = raw.replace(/[.,]00$/, '');
  const amount = Number(withoutZeroDecimals.replace(/[.,]/g, ''));
  return Number.isInteger(amount) && amount > 0 ? amount : null;
}

export function hasExplicitIncomingMarker(text: string): boolean {
  return /(?:^|[\s:])\+\s*[0-9][0-9.,]*\s*(?:VND|VNĐ|đ)/i.test(text);
}

const OUTGOING_KEYWORDS =
  /\b(chuyển\s*(?:tiền|khoản)|chuyen\s*(?:tien|khoan)|rút\s*tiền|rut\s*tien|thanh\s*toán|thanh\s*toan|trừ\s*tiền|tru\s*tien|ghi\s*nợ|ghi\s*no|chi\s*tiền|chi\s*tien|debit|outgoing)\b/i;

export function looksLikeOutgoingTransfer(text: string): boolean {
  const credit = hasExplicitIncomingMarker(text);
  if (credit) return false;
  const debit = /[-−]\s*[0-9][0-9.,]*\s*(?:VND|VNĐ|đ)/i.test(text);
  return debit || OUTGOING_KEYWORDS.test(text);
}

export interface ParsedStripeEvent {
  id: string;
  type: string;
  object: JsonObject;
}

export function parseStripeEvent(raw: string): ParsedStripeEvent | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const event = asObject(parsed);
  const id = asString(event.id);
  const type = asString(event.type);
  const data = asObject(event.data);
  const object = asObject(data.object);
  if (!id || !type) return null;
  return { id, type, object };
}

export function readStripePeriod(object: JsonObject): {
  start: Date | null;
  end: Date | null;
} {
  const items = asObject(object.items);
  const firstItem = Array.isArray(items.data)
    ? asObject(items.data[0])
    : {};

  const startSeconds =
    asNumber(firstItem.current_period_start) ??
    asNumber(object.current_period_start);
  const endSeconds =
    asNumber(firstItem.current_period_end) ??
    asNumber(object.current_period_end);

  return {
    start: startSeconds ? new Date(startSeconds * 1_000) : null,
    end: endSeconds ? new Date(endSeconds * 1_000) : null,
  };
}
