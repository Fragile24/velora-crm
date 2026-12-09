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
