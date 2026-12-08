export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const DEFAULT_TENANT_SLUG = "velora";

let activeActorUserId: string | null = null;

export function setActiveActorUserId(userId: string | null): void {
  activeActorUserId = userId;
}

export function getActiveActorUserId(tenantSlug?: string): string | null {
  if (activeActorUserId) return activeActorUserId;
  if (typeof window !== "undefined" && tenantSlug) {
    return window.localStorage.getItem(`velora:active-user:${tenantSlug}`);
  }
  return null;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  tenantSlug?: string;
  userId?: string | null;
  body?: unknown;
  skipTenantHeader?: boolean;
  skipUserHeader?: boolean;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const record = payload as { message?: unknown };
  if (typeof record.message === "string") return record.message;
  if (Array.isArray(record.message) && typeof record.message[0] === "string") {
    return record.message[0];
  }
  return fallback;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const {
    tenantSlug = DEFAULT_TENANT_SLUG,
    userId,
    body,
    skipTenantHeader,
    skipUserHeader,
    headers: customHeaders,
    ...rest
  } = options;

  const headers = new Headers(customHeaders);
  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!skipTenantHeader && tenantSlug) {
    headers.set("x-tenant-slug", tenantSlug);
  }
  if (!skipTenantHeader && !skipUserHeader) {
    const resolvedUserId =
      userId !== undefined ? userId : getActiveActorUserId(tenantSlug);
    if (resolvedUserId) {
      headers.set("x-user-id", resolvedUserId);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    cache: "no-store",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    throw new ApiError(
      extractErrorMessage(payload, `Request failed (${response.status})`),
      response.status,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function apiDownload(
  path: string,
  body: unknown,
  tenantSlug = DEFAULT_TENANT_SLUG,
  fallbackFilename = "export.csv",
): Promise<{ filename: string }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-tenant-slug": tenantSlug,
  };
  const resolvedUserId = getActiveActorUserId(tenantSlug);
  if (resolvedUserId) {
    headers["x-user-id"] = resolvedUserId;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    throw new ApiError(
      extractErrorMessage(payload, `Export failed (${response.status})`),
      response.status,
    );
  }

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] ?? fallbackFilename;

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return { filename };
}
