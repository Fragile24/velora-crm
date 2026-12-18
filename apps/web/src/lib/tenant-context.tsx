"use client";

import { OverlayHost } from "@ui-sdk/react/overlays";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  fetchAuthSession,
  signInRequest,
  signOutRequest,
  signUpRequest,
} from "@/features/auth/auth.api";
import type {
  AuthSessionInfo,
  AuthUser,
  SignInResponse,
  SignUpPayload,
} from "@/features/auth/auth.types";
import { fetchWorkspaceEntitlements } from "@/features/billing/billing.api";
import type {
  PlanFeature,
  WorkspaceEntitlements,
} from "@/features/billing/billing.types";
import { fetchPublicReleaseStatus } from "@/features/platform-admin/platform-admin.api";
import type { PublicSiteReleaseStatus } from "@/features/platform-admin/platform-admin.types";
import {
  apiFetch,
  DEFAULT_TENANT_SLUG,
  invalidateApiCache,
  setApiCacheUser,
  type ApiError,
} from "./api-client";
import { getErrorMessage } from "./i18n/error-messages";
import { I18nProvider } from "./i18n/i18n-context";

export interface TenantWorkspace {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  defaultLocale?: string;
  timezone?: string;
  defaultCurrency?: string;
  dateFormat?: string;
  timeFormat?: string;
  weekStartsOn?: number;
  fiscalYearStartMonth?: number;
  website?: string | null;
  phone?: string | null;
  industry?: string | null;
  description?: string | null;
}

export interface TenantMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  status?: string;
  organizationRoleId?: string | null;
  roleName?: string;
  roleSlug?: string;
  isSystemRole?: boolean;
  jobTitle?: string | null;
  department?: string | null;
  preferredLocale?: string | null;
  joinedAt?: string;
}

export interface CurrentActor {
  userId: string;
  memberId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  preferredLocale: string | null;
  baseRole: string;
  status: string;
  organizationRoleId: string | null;
  roleName: string;
  roleSlug: string;
  isSystemRole: boolean;
  permissions: string[];
}

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface TenantContextValue {
  tenantSlug: string;
  activeTenant: TenantWorkspace | null;
  tenants: TenantWorkspace[];
  members: TenantMember[];
  currentActor: CurrentActor | null;
  entitlements: WorkspaceEntitlements | null;
  entitlementsStatus: "loading" | "ready" | "error";
  authStatus: AuthStatus;
  workspaceError: string | null;
  releaseStatus: PublicSiteReleaseStatus | null;
  releaseLoaded: boolean;
  sessionChecked: boolean;
  sessionUser: AuthUser | null;
  session: AuthSessionInfo | null;
  setTenantSlug: (slug: string) => void;
  setReleaseStatus: (next: PublicSiteReleaseStatus) => void;
  refreshReleaseStatus: () => Promise<void>;
  can: (permission: string) => boolean;
  hasAnyPermission: (permissions: readonly string[]) => boolean;
  hasFeature: (feature: PlanFeature) => boolean;
  retryEntitlements: () => void;
  refreshWorkspace: (preferredSlug?: string) => Promise<void>;
  retryWorkspace: () => void;
  signIn: (email: string, password: string, targetTenantSlug?: string) => Promise<SignInResponse>;
  signUp: (payload: SignUpPayload) => Promise<SignInResponse>;
  signOut: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);
const STORAGE_KEY = "velora:active-tenant-slug";
const DEFAULT_PRELAUNCH_STATUS: PublicSiteReleaseStatus = {
  isReleased: false,
  titleEn: "Launching soon",
  titleVi: "Sắp ra mắt",
  messageEn: "Velora CRM is launching soon. Check back shortly.",
  messageVi: "Velora CRM sắp ra mắt. Vui lòng quay lại sau.",
  launchDate: null,
  updatedAt: null,
};

function readStoredSlug(): string {
  if (typeof window === "undefined") return DEFAULT_TENANT_SLUG;
  try {
    return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_TENANT_SLUG;
  } catch {
    return DEFAULT_TENANT_SLUG;
  }
}

let storedSlugSnapshot: string | null = null;
const storedSlugListeners = new Set<() => void>();

function subscribeStoredSlug(listener: () => void): () => void {
  storedSlugListeners.add(listener);
  return () => {
    storedSlugListeners.delete(listener);
  };
}

function getClientStoredSlug(): string {
  if (storedSlugSnapshot === null) {
    storedSlugSnapshot = readStoredSlug();
  }
  return storedSlugSnapshot;
}

function getServerStoredSlug(): string {
  return DEFAULT_TENANT_SLUG;
}

function writeStoredSlug(slug: string): void {
  storedSlugSnapshot = slug;
  if (typeof window !== "undefined") {
    try {
      if (slug) {
        window.localStorage.setItem(STORAGE_KEY, slug);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
  for (const listener of storedSlugListeners) {
    listener();
  }
}

export function TenantProvider({ children }: { children: ReactNode }) {
  const tenantSlug = useSyncExternalStore(
    subscribeStoredSlug,
    getClientStoredSlug,
    getServerStoredSlug,
  );
  const [tenants, setTenants] = useState<TenantWorkspace[]>([]);
  const [members, setMembers] = useState<TenantMember[]>([]);
  const [currentActor, setCurrentActor] = useState<CurrentActor | null>(null);
  const [entitlements, setEntitlements] =
    useState<WorkspaceEntitlements | null>(null);
  const [entitlementsStatus, setEntitlementsStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [releaseStatus, setReleaseStatus] =
    useState<PublicSiteReleaseStatus | null>(null);
  const [releaseLoaded, setReleaseLoaded] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [bootstrapTick, setBootstrapTick] = useState(0);
  const [sessionUser, setSessionUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSessionInfo | null>(null);

  const loadedWorkspaceSlugRef = useRef<string | null>(null);
  const attemptedWorkspaceSlugsRef = useRef<Set<string>>(new Set());
  const pendingActorRef = useRef<{
    slug: string;
    promise: Promise<CurrentActor>;
  } | null>(null);
  const entitlementsRequestRef = useRef(0);

  const setTenantSlug = useCallback((slug: string) => {
    setWorkspaceError(null);
    if (loadedWorkspaceSlugRef.current && loadedWorkspaceSlugRef.current !== slug) {
      loadedWorkspaceSlugRef.current = null;
      setCurrentActor(null);
      setMembers([]);
      setEntitlements(null);
    }
    writeStoredSlug(slug);
  }, []);

  const loadEntitlements = useCallback((slug: string) => {
    const requestId = ++entitlementsRequestRef.current;
    setEntitlementsStatus("loading");
    void fetchWorkspaceEntitlements(slug, { skipAuthRedirect: true })
      .then((workspaceEntitlements) => {
        if (
          requestId !== entitlementsRequestRef.current ||
          loadedWorkspaceSlugRef.current !== slug
        ) {
          return;
        }
        setEntitlements(workspaceEntitlements);
        setEntitlementsStatus("ready");
      })
      .catch(() => {
        if (
          requestId !== entitlementsRequestRef.current ||
          loadedWorkspaceSlugRef.current !== slug
        ) {
          return;
        }
        setEntitlementsStatus("error");
      });
  }, []);

  const loadActor = useCallback((slug: string) => {
    return apiFetch<CurrentActor>("/api/organization/me", {
      tenantSlug: slug,
      skipAuthRedirect: true,
    });
  }, []);

  const requestActor = useCallback(
    (slug: string) => {
      if (pendingActorRef.current?.slug === slug) {
        return pendingActorRef.current.promise;
      }
      const promise = loadActor(slug).finally(() => {
        if (pendingActorRef.current?.slug === slug) {
          pendingActorRef.current = null;
        }
      });
      pendingActorRef.current = { slug, promise };
      return promise;
    },
    [loadActor],
  );

  const applyActor = useCallback((slug: string, actor: CurrentActor) => {
    setWorkspaceError(null);
    setCurrentActor(actor);
    loadedWorkspaceSlugRef.current = slug;
    attemptedWorkspaceSlugsRef.current.add(slug);

    if (
      actor.baseRole === "OWNER" ||
      actor.permissions.includes("members:read")
    ) {
      void apiFetch<TenantMember[]>("/api/tenants/members", {
        tenantSlug: slug,
        skipAuthRedirect: true,
      })
        .then((memberList) => {
          if (loadedWorkspaceSlugRef.current === slug) {
            setMembers(memberList);
          }
        })
        .catch(() => undefined);
    }

    loadEntitlements(slug);
  }, [loadEntitlements]);

  const retryEntitlements = useCallback(() => {
    if (tenantSlug) loadEntitlements(tenantSlug);
  }, [loadEntitlements, tenantSlug]);

  useEffect(() => {
    let active = true;
    const initialSlug = readStoredSlug();

    fetchPublicReleaseStatus()
      .then((status) => {
        if (!active) return;
        setReleaseStatus(status);
      })
      .catch(() => {
        if (!active) return;
        // Keep releaseStatus null on outage; only an explicit pre-launch
        // response should put the app into Coming Soon mode.
        setReleaseLoaded(true);
      })
      .finally(() => {
        if (active) setReleaseLoaded(true);
      });

    // Start the critical actor check alongside the session check so first paint
    // never waits on slower member list or billing quota aggregations.
    const earlyActor = initialSlug
      ? requestActor(initialSlug).catch(() => null)
      : Promise.resolve(null);

    fetchAuthSession()
      .then(async (data) => {
        if (!active) return;
        setWorkspaceError(null);
        setApiCacheUser(data.user.id);
        setSessionUser(data.user);
        setSession(data.session);
        setTenants(data.workspaces);
        setAuthStatus("authenticated");

        const stored = readStoredSlug();
        const nextSlug =
          data.workspaces.find((workspace) => workspace.slug === stored)
            ?.slug ??
          data.workspaces[0]?.slug ??
          "";
        setTenantSlug(nextSlug);

        if (nextSlug && nextSlug === initialSlug) {
          const actor = await earlyActor;
          if (active && actor) {
            applyActor(initialSlug, actor);
          }
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const status = (error as Partial<ApiError>)?.status;
        const code = (error as Partial<ApiError>)?.code;
        if (status === 503 && code === "SITE_NOT_RELEASED") {
          loadedWorkspaceSlugRef.current = null;
          setWorkspaceError(null);
          setReleaseStatus((prev) => prev ?? DEFAULT_PRELAUNCH_STATUS);
          setReleaseLoaded(true);
          setSessionUser(null);
          setSession(null);
          setTenants([]);
          setMembers([]);
          setCurrentActor(null);
          setEntitlements(null);
          setAuthStatus("unauthenticated");
          return;
        }
        if (status === 503) {
          loadedWorkspaceSlugRef.current = null;
          setWorkspaceError(
            getErrorMessage(
              error,
              "The service is temporarily unavailable. Please try again shortly.",
              "Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau ít phút.",
            ),
          );
          setSessionUser(null);
          setSession(null);
          setTenants([]);
          setMembers([]);
          setCurrentActor(null);
          setEntitlements(null);
          return;
        }
        if (status === 401) {
          setWorkspaceError(null);
          setAuthStatus("unauthenticated");
          setSessionUser(null);
          setSession(null);
          setTenants([]);
          setMembers([]);
          setCurrentActor(null);
          setEntitlements(null);
          return;
        }
        if (status === 403) {
          setWorkspaceError(
            getErrorMessage(
              error,
              "You do not have access to this workspace. Choose another workspace or contact an administrator.",
              "Bạn không có quyền truy cập không gian làm việc này. Hãy chọn không gian khác hoặc liên hệ quản trị viên.",
            ),
          );
          setAuthStatus("authenticated");
          return;
        }
        setWorkspaceError(
          getErrorMessage(
            error,
            "Could not reach the server to load your workspace. Please try again.",
            "Không thể kết nối máy chủ để tải không gian làm việc. Vui lòng thử lại.",
          ),
        );
      })
      .finally(() => {
        if (active) setSessionChecked(true);
      });

    return () => {
      active = false;
    };
  }, [applyActor, bootstrapTick, requestActor, setTenantSlug]);

  useEffect(() => {
    if (authStatus !== "authenticated" || !tenantSlug) return;
    if (loadedWorkspaceSlugRef.current === tenantSlug) return;

    let active = true;
    requestActor(tenantSlug)
      .then((actor) => {
        if (!active) return;
        applyActor(tenantSlug, actor);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        const status = (error as Partial<ApiError>)?.status;
        if (status === 401) {
          loadedWorkspaceSlugRef.current = null;
          setCurrentActor(null);
          setSessionUser(null);
          setSession(null);
          setAuthStatus("unauthenticated");
          return;
        }
        if (status === 503) {
          const code = (error as Partial<ApiError>)?.code;
          if (code === "SITE_NOT_RELEASED") {
            setWorkspaceError(null);
            setReleaseStatus((prev) => prev ?? DEFAULT_PRELAUNCH_STATUS);
            setReleaseLoaded(true);
          } else {
            setWorkspaceError(
              getErrorMessage(
                error,
                "The service is temporarily unavailable. Please try again shortly.",
                "Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau ít phút.",
              ),
            );
          }
          return;
        }
        if (status === 403 || status === 404) {
          attemptedWorkspaceSlugsRef.current.add(tenantSlug);
          const fallback = tenants.find(
            (item) =>
              item.slug !== tenantSlug &&
              item.status === "ACTIVE" &&
              !attemptedWorkspaceSlugsRef.current.has(item.slug),
          );
          if (fallback) {
            setTenantSlug(fallback.slug);
            return;
          }
          loadedWorkspaceSlugRef.current = null;
          setCurrentActor(null);
          setWorkspaceError(
            getErrorMessage(
              error,
              "Could not load workspace permissions. Please try again.",
              "Không thể tải thông tin không gian làm việc. Vui lòng thử lại.",
            ),
          );
          return;
        }
        setWorkspaceError(
          getErrorMessage(
            error,
            "Could not load workspace permissions. Please try again.",
            "Không thể tải thông tin không gian làm việc. Vui lòng thử lại.",
          ),
        );
      });

    return () => {
      active = false;
    };
  }, [
    applyActor,
    authStatus,
    bootstrapTick,
    requestActor,
    setTenantSlug,
    tenantSlug,
    tenants,
  ]);

  const retryWorkspace = useCallback(() => {
    invalidateApiCache();
    loadedWorkspaceSlugRef.current = null;
    attemptedWorkspaceSlugsRef.current.clear();
    pendingActorRef.current = null;
    setWorkspaceError(null);
    setBootstrapTick((n) => n + 1);
  }, []);

  const refreshReleaseStatus = useCallback(async () => {
    try {
      const status = await fetchPublicReleaseStatus();
      setReleaseStatus(status);
    } catch {
      // Leave releaseStatus unchanged on transient failures.
    } finally {
      setReleaseLoaded(true);
    }
  }, []);

  const refreshWorkspace = useCallback(async (preferredSlug?: string) => {
    invalidateApiCache();
    const data = await fetchAuthSession();
    setApiCacheUser(data.user.id);
    setSessionUser(data.user);
    setSession(data.session);
    setTenants(data.workspaces);
    const requestedSlug = preferredSlug ?? tenantSlug;

    const nextSlug = data.workspaces.some(
      (workspace) => workspace.slug === requestedSlug,
    )
      ? requestedSlug
      : (data.workspaces[0]?.slug ?? "");

    if (!nextSlug) {
      setTenantSlug("");
      setCurrentActor(null);
      setMembers([]);
      setEntitlements(null);
      setEntitlementsStatus("loading");
      loadedWorkspaceSlugRef.current = null;
      return;
    }

    if (nextSlug !== tenantSlug) {
      setTenantSlug(nextSlug);
    }

    const actor = await loadActor(nextSlug);
    applyActor(nextSlug, actor);
  }, [applyActor, loadActor, setTenantSlug, tenantSlug]);

  const signIn = useCallback(
    async (email: string, password: string, targetTenantSlug?: string) => {
      setWorkspaceError(null);
      invalidateApiCache();
      loadedWorkspaceSlugRef.current = null;
      attemptedWorkspaceSlugsRef.current.clear();
      pendingActorRef.current = null;
      const result = await signInRequest({
        email,
        password,
        ...(targetTenantSlug ? { tenantSlug: targetTenantSlug } : {}),
      });

      setApiCacheUser(result.user.id);
      if (result.tenantSlug) {
        const actor = await loadActor(result.tenantSlug);
        setSessionUser(result.user);
        setSession(result.session);
        setTenants(result.workspaces);
        setTenantSlug(result.tenantSlug);
        applyActor(result.tenantSlug, actor);
        setAuthStatus("authenticated");
        setSessionChecked(true);
        return result;
      }

      setSessionUser(result.user);
      setSession(result.session);
      setTenants(result.workspaces);
      setTenantSlug("");
      setCurrentActor(null);
      setMembers([]);
      setEntitlements(null);
      setEntitlementsStatus("loading");
      setAuthStatus("authenticated");
      setSessionChecked(true);
      return result;
    },
    [applyActor, loadActor, setTenantSlug],
  );

  const signUp = useCallback(
    async (payload: SignUpPayload) => {
      setWorkspaceError(null);
      invalidateApiCache();
      loadedWorkspaceSlugRef.current = null;
      attemptedWorkspaceSlugsRef.current.clear();
      pendingActorRef.current = null;
      const result = await signUpRequest(payload);

      setApiCacheUser(result.user.id);
      if (result.tenantSlug) {
        const actor = await loadActor(result.tenantSlug);
        setSessionUser(result.user);
        setSession(result.session);
        setTenants(result.workspaces);
        setTenantSlug(result.tenantSlug);
        applyActor(result.tenantSlug, actor);
        setAuthStatus("authenticated");
        setSessionChecked(true);
        return result;
      }

      setSessionUser(result.user);
      setSession(result.session);
      setTenants(result.workspaces);
      setTenantSlug("");
      setCurrentActor(null);
      setMembers([]);
      setEntitlements(null);
      setEntitlementsStatus("loading");
      setAuthStatus("authenticated");
      setSessionChecked(true);
      return result;
    },
    [applyActor, loadActor, setTenantSlug],
  );

  const signOut = useCallback(async () => {
    try {
      await signOutRequest();
    } catch {
      // Clear local session state even if the API is unreachable
    } finally {
      invalidateApiCache();
      setApiCacheUser(null);
      loadedWorkspaceSlugRef.current = null;
      attemptedWorkspaceSlugsRef.current.clear();
      pendingActorRef.current = null;
      setWorkspaceError(null);
      setAuthStatus("unauthenticated");
      setSessionUser(null);
      setSession(null);
      setTenants([]);
      setMembers([]);
      setCurrentActor(null);
      setEntitlements(null);
      setEntitlementsStatus("loading");
      setTenantSlug("");
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, [setTenantSlug]);

  const activeTenant = useMemo(
    () => tenants.find((tenant) => tenant.slug === tenantSlug) ?? null,
    [tenants, tenantSlug],
  );

  const permissionSet = useMemo(
    () => new Set(currentActor?.permissions ?? []),
    [currentActor],
  );

  const can = useCallback(
    (permission: string) => {
      if (authStatus !== "authenticated" || !currentActor) return false;
      if (currentActor.baseRole === "OWNER") return true;
      return permissionSet.has(permission);
    },
    [authStatus, currentActor, permissionSet],
  );

  const hasAnyPermission = useCallback(
    (permissions: readonly string[]) => permissions.some((p) => can(p)),
    [can],
  );

  const hasFeature = useCallback(
    (feature: PlanFeature) => {
      if (!entitlements) return true;
      return Boolean(entitlements.entitlements[feature]);
    },
    [entitlements],
  );

  const value = useMemo<TenantContextValue>(
    () => ({
      tenantSlug,
      activeTenant,
      tenants,
      members,
      currentActor,
      entitlements,
      entitlementsStatus,
      authStatus,
      workspaceError,
      releaseStatus,
      releaseLoaded,
      sessionChecked,
      sessionUser,
      session,
      setTenantSlug,
      setReleaseStatus,
      refreshReleaseStatus,
      can,
      hasAnyPermission,
      hasFeature,
      retryEntitlements,
      refreshWorkspace,
      retryWorkspace,
      signIn,
      signUp,
      signOut,
    }),
    [
      activeTenant,
      authStatus,
      can,
      currentActor,
      entitlements,
      entitlementsStatus,
      hasAnyPermission,
      hasFeature,
      retryEntitlements,
      members,
      refreshReleaseStatus,
      refreshWorkspace,
      releaseLoaded,
      releaseStatus,
      retryWorkspace,
      session,
      sessionChecked,
      sessionUser,
      setTenantSlug,
      signIn,
      signUp,
      signOut,
      tenantSlug,
      tenants,
      workspaceError,
    ],
  );

  return (
    <TenantContext.Provider value={value}>
      <I18nProvider
        orgLocale={activeTenant?.defaultLocale}
        userLocale={currentActor?.preferredLocale ?? sessionUser?.preferredLocale}
        timezone={activeTenant?.timezone ?? "UTC"}
        currency={activeTenant?.defaultCurrency ?? "USD"}
        dateFormat={activeTenant?.dateFormat ?? "YYYY-MM-DD"}
        timeFormat={activeTenant?.timeFormat ?? "24h"}
        tenantSlug={tenantSlug}
        onUserLocaleUpdated={refreshWorkspace}
      >
        {children}
        <OverlayHost />
      </I18nProvider>
    </TenantContext.Provider>
  );
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error("useTenant must be used inside TenantProvider");
  }
  return ctx;
}
