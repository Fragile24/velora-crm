export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const DEFAULT_TENANT_SLUG = "velora";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  tenantSlug?: string;
  body?: unknown;
  skipTenantHeader?: boolean;
  skipAuthRedirect?: boolean;
  /** Always hit the network and refresh the cached value for this path. */
  bypassCache?: boolean;
}

/**
 * Short-lived, in-memory read cache. CRM screens re-mount often (list <-> detail
 * <-> edit), and every mount used to refetch. Reusing a recent response makes
 * those transitions paint instantly while keeping staleness bounded.
 */
const READ_CACHE_TTL_MS = 15_000;
const readCache = new Map<string, { expiresAt: number; value: unknown }>();
const inflightReads = new Map<string, Promise<unknown>>();

/** Drop cached reads, e.g. after an explicit refresh or a sign-out. */
export function invalidateApiCache(): void {
  readCache.clear();
}

function extractError(payload: unknown, fallback: string): {
  message: string;
  code?: string;
} {
  if (!payload || typeof payload !== "object") {
    return { message: fallback };
  }
  const record = payload as { message?: unknown; code?: unknown };
  const code =
    typeof record.code === "string" ? record.code : undefined;
  if (typeof record.message === "string") {
    return { message: record.message, code };
  }
  if (Array.isArray(record.message) && typeof record.message[0] === "string") {
    return { message: record.message[0], code };
  }
  return { message: fallback, code };
}

function redirectToSignIn(reason: string): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname.startsWith("/signin")) return;

  const url = new URL("/signin", window.location.origin);
  url.searchParams.set("reason", reason);
  window.location.assign(url.toString());
}

export function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const {
    tenantSlug = DEFAULT_TENANT_SLUG,
    body,
    skipTenantHeader,
    skipAuthRedirect,
    bypassCache,
    headers: customHeaders,
    ...rest
  } = options;

  const method = (rest.method ?? "GET").toUpperCase();
  const cacheable = method === "GET" && !bypassCache;
  const cacheKey = `${tenantSlug}|${path}`;

  if (cacheable) {
    const cached = readCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return Promise.resolve(cached.value as T);
    }
    if (!rest.signal) {
      const pending = inflightReads.get(cacheKey);
      if (pending) return pending as Promise<T>;
    }
  }

  const request = (async (): Promise<T> => {
    const headers = new Headers(customHeaders);
    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (!skipTenantHeader && tenantSlug) {
      headers.set("x-tenant-slug", tenantSlug);
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
      credentials: "include",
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
      const error = extractError(
        payload,
        `Request failed (${response.status})`,
      );
      if (response.status === 401 && !skipAuthRedirect) {
        redirectToSignIn("session-ended");
      }
      throw new ApiError(error.message, response.status, error.code);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  })();

  if (cacheable) {
    if (!rest.signal) inflightReads.set(cacheKey, request as Promise<unknown>);
    request
      .then((value) => {
        readCache.set(cacheKey, {
          expiresAt: Date.now() + READ_CACHE_TTL_MS,
          value,
        });
      })
      .catch(() => {
        // Failed reads are never cached.
      })
      .finally(() => {
        if (!rest.signal && inflightReads.get(cacheKey) === request) {
          inflightReads.delete(cacheKey);
        }
      });
  } else if (method !== "GET") {
    // Any mutation can invalidate any read; clearing is cheap and predictable.
    request.then(invalidateApiCache).catch(() => {
      // A failed mutation leaves the cache untouched.
    });
  }

  return request;
}

export async function apiUpload<T>(
  path: string,
  formData: FormData,
  options: { tenantSlug?: string } = {},
): Promise<T> {
  const tenantSlug = options.tenantSlug ?? DEFAULT_TENANT_SLUG;
  const headers = new Headers();
  headers.set("x-tenant-slug", tenantSlug);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers,
    credentials: "include",
    body: formData,
    cache: "no-store",
  });

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const error = extractError(
      payload,
      `Upload failed (${response.status})`,
    );
    if (response.status === 401) {
      redirectToSignIn("session-ended");
    }
    throw new ApiError(error.message, response.status, error.code);
  }

  invalidateApiCache();
  return (await response.json()) as T;
}

function parseDownloadFilename(disposition: string): string | null {
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch {
      return encoded;
    }
  }
  return /filename="([^"]+)"/.exec(disposition)?.[1] ?? null;
}

export async function apiFileDownload(
  path: string,
  tenantSlug = DEFAULT_TENANT_SLUG,
  fallbackFilename = "download",
): Promise<{ filename: string }> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "x-tenant-slug": tenantSlug },
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const error = extractError(
      payload,
      `Download failed (${response.status})`,
    );
    if (response.status === 401) {
      redirectToSignIn("session-ended");
    }
    throw new ApiError(error.message, response.status, error.code);
  }

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const filename =
    parseDownloadFilename(disposition) ?? fallbackFilename;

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

export async function apiDownload(
  path: string,
  body: unknown,
  tenantSlug = DEFAULT_TENANT_SLUG,
  fallbackFilename = "export.csv",
): Promise<{ filename: string }> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-tenant-slug": tenantSlug,
    },
    credentials: "include",
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const error = extractError(
      payload,
      `Export failed (${response.status})`,
    );
    if (response.status === 401) {
      redirectToSignIn("session-ended");
    }
    throw new ApiError(error.message, response.status, error.code);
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
