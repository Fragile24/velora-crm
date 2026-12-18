import {
  localizeApiErrorPayload,
  localizeNetworkError,
  type ApiErrorFallbackKind,
} from "@/lib/i18n/error-messages";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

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
 * Stale-while-revalidate in-memory read cache with bounded LRU eviction.
 * Fresh hits (< 30s) resolve immediately; stale hits (< 5m) return cached data
 * via peekApiCache for zero-flash rendering while revalidating in the background.
 */
const FRESH_TTL_MS = 30_000;
const STALE_TTL_MS = 5 * 60_000;
const MAX_CACHE_ENTRIES = 300;

interface CacheEntry {
  freshUntil: number;
  staleUntil: number;
  value: unknown;
}

const readCache = new Map<string, CacheEntry>();
let activeCacheUser = "anonymous";
let cacheGeneration = 0;
interface InflightRead {
  promise: Promise<unknown>;
  controller: AbortController | null;
}
const inflightReads = new Map<string, InflightRead>();

export function setApiCacheUser(userId: string | null): void {
  const nextUser = userId ?? "anonymous";
  if (nextUser === activeCacheUser) return;
  activeCacheUser = nextUser;
  invalidateApiCache();
}

function makeCacheKey(path: string, tenantSlug = DEFAULT_TENANT_SLUG): string {
  return `${activeCacheUser}|${tenantSlug}|${path}`;
}

function extractCachePath(key: string): string {
  const first = key.indexOf("|");
  const second = first >= 0 ? key.indexOf("|", first + 1) : -1;
  return second >= 0 ? key.slice(second + 1) : key;
}

function writeCache(key: string, value: unknown): void {
  const now = Date.now();
  if (readCache.has(key)) {
    readCache.delete(key);
  } else if (readCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = readCache.keys().next().value;
    if (oldestKey !== undefined) {
      readCache.delete(oldestKey);
    }
  }
  readCache.set(key, {
    freshUntil: now + FRESH_TTL_MS,
    staleUntil: now + STALE_TTL_MS,
    value,
  });
}

/**
 * Synchronously read a cached GET response for instant first-frame hydration.
 * Returns undefined if missing or past the stale window.
 */
export function peekApiCache<T>(
  path: string,
  tenantSlug = DEFAULT_TENANT_SLUG,
): T | undefined {
  const key = makeCacheKey(path, tenantSlug);
  const entry = readCache.get(key);
  if (!entry) return undefined;
  if (entry.staleUntil <= Date.now()) {
    readCache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

/**
 * Drop cached reads. Pass path prefixes (e.g. `["/api/leads", "/api/analytics"]`)
 * to invalidate only affected modules, or omit to clear everything.
 */
export function invalidateApiCache(pathPrefixes?: readonly string[]): void {
  // Never abort in-flight reads: callers own their controllers. Bump a cache
  // generation instead so responses started before this invalidation cannot
  // repopulate the cache with stale data.
  cacheGeneration += 1;
  if (!pathPrefixes || pathPrefixes.length === 0) {
    inflightReads.clear();
    readCache.clear();
    return;
  }
  for (const key of Array.from(inflightReads.keys())) {
    const path = extractCachePath(key);
    if (pathPrefixes.some((prefix) => path.startsWith(prefix))) {
      inflightReads.delete(key);
    }
  }
  for (const key of Array.from(readCache.keys())) {
    const path = extractCachePath(key);
    if (pathPrefixes.some((prefix) => path.startsWith(prefix))) {
      readCache.delete(key);
    }
  }
}

function deriveInvalidationPrefixes(mutationPath: string): string[] | undefined {
  const clean = mutationPath.split("?")[0] ?? "";
  const segments = clean.split("/").filter(Boolean);
  if (segments[0] !== "api" || !segments[1]) return undefined;

  const resource = segments[1];
  const prefixes = [`/api/${resource}`];

  if (
    resource === "leads" ||
    resource === "contacts" ||
    resource === "accounts" ||
    resource === "deals" ||
    resource === "tasks" ||
    resource === "calls" ||
    resource === "meetings" ||
    resource === "campaigns"
  ) {
    const related = segments[3];
    if (
      resource === "leads" &&
      (related === "campaigns" || related === "deals")
    ) {
      prefixes.push(`/api/${related}`);
    } else if (
      (resource === "campaigns" || resource === "deals") &&
      related === "leads"
    ) {
      prefixes.push("/api/leads");
    }
    prefixes.push("/api/analytics", "/api/billing", "/api/history");
  } else if (resource === "documents") {
    prefixes.push("/api/billing");
  } else if (resource === "notes") {
    prefixes.push("/api/history");
  } else if (resource === "organization") {
    prefixes.push("/api/tenants", "/api/billing", "/api/auth");
  } else if (resource === "billing" || resource === "tenants" || resource === "account") {
    return undefined;
  }

  return prefixes;
}

/** Fire-and-forget cache warmup on hover/focus intent. */
export function prefetchApi(
  path: string,
  tenantSlug = DEFAULT_TENANT_SLUG,
): void {
  if (typeof window === "undefined") return;
  const key = makeCacheKey(path, tenantSlug);
  const cached = readCache.get(key);
  if (cached && cached.freshUntil > Date.now()) return;
  if (inflightReads.has(key)) return;
  void apiFetch(path, { tenantSlug, skipAuthRedirect: true }).catch(
    () => undefined,
  );
}

function extractError(
  payload: unknown,
  status: number,
  kind: ApiErrorFallbackKind,
): {
  message: string;
  code?: string;
} {
  return localizeApiErrorPayload(payload, status, kind);
}

function redirectToSignIn(reason: string): void {
  if (typeof window === "undefined") return;
  if (
    window.location.pathname.startsWith("/signin") ||
    window.location.pathname.startsWith("/signup")
  ) {
    return;
  }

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
  const cacheKey = makeCacheKey(path, tenantSlug);

  if (cacheable) {
    const cached = readCache.get(cacheKey);
    const now = Date.now();
    if (cached && cached.freshUntil > now) {
      return Promise.resolve(cached.value as T);
    }
    if (!rest.signal) {
      const pending = inflightReads.get(cacheKey);
      if (pending) return pending.promise as Promise<T>;
    }
  }

  const readController =
    cacheable && !rest.signal ? new AbortController() : null;
  const requestSignal = rest.signal ?? readController?.signal;
  const requestGeneration = cacheGeneration;
  const request = (async (): Promise<T> => {
    const headers = new Headers(customHeaders);
    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (!skipTenantHeader && tenantSlug) {
      headers.set("x-tenant-slug", tenantSlug);
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...rest,
        signal: requestSignal,
        headers,
        credentials: "include",
        cache: "no-store",
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      throw localizeNetworkError(err);
    }

    if (!response.ok) {
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      const error = extractError(payload, response.status, "request");
      if (response.status === 401 && !skipAuthRedirect) {
        redirectToSignIn("session-ended");
      }
      throw new ApiError(error.message, response.status, error.code);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const rawText = await response.text();
    if (!rawText) {
      return undefined as T;
    }
    try {
      return JSON.parse(rawText) as T;
    } catch {
      throw new ApiError("Unexpected response from server.", response.status);
    }
  })();

  if (cacheable) {
    if (!rest.signal) {
      inflightReads.set(cacheKey, {
        promise: request as Promise<unknown>,
        controller: readController,
      });
    }
    request
      .then((value) => {
        if (
          requestGeneration === cacheGeneration &&
          !requestSignal?.aborted
        ) {
          writeCache(cacheKey, value);
        }
      })
      .catch(() => {
        // Failed reads are never cached.
      })
      .finally(() => {
        if (
          !rest.signal &&
          inflightReads.get(cacheKey)?.promise ===
            (request as Promise<unknown>)
        ) {
          inflightReads.delete(cacheKey);
        }
      });
  } else if (method !== "GET") {
    const prefixes = deriveInvalidationPrefixes(path);
    request
      .then(() => invalidateApiCache(prefixes))
      .catch(() => {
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

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers,
      credentials: "include",
      body: formData,
      cache: "no-store",
    });
  } catch (err) {
    throw localizeNetworkError(err);
  }

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const error = extractError(payload, response.status, "upload");
    if (response.status === 401) {
      redirectToSignIn("session-ended");
    }
    throw new ApiError(error.message, response.status, error.code);
  }

  invalidateApiCache(deriveInvalidationPrefixes(path));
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
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { "x-tenant-slug": tenantSlug },
      credentials: "include",
      cache: "no-store",
    });
  } catch (err) {
    throw localizeNetworkError(err);
  }

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const error = extractError(payload, response.status, "download");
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
  setTimeout(() => URL.revokeObjectURL(url), 1_000);

  return { filename };
}

export async function apiDownload(
  path: string,
  body: unknown,
  tenantSlug = DEFAULT_TENANT_SLUG,
  fallbackFilename = "export.csv",
): Promise<{ filename: string }> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-tenant-slug": tenantSlug,
      },
      credentials: "include",
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw localizeNetworkError(err);
  }

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const error = extractError(payload, response.status, "export");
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
  setTimeout(() => URL.revokeObjectURL(url), 1_000);

  return { filename };
}
