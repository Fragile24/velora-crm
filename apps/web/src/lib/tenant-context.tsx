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
  authStatus: AuthStatus;
  workspaceError: string | null;
  releaseStatus: PublicSiteReleaseStatus | null;
  releaseLoaded: boolean;
  sessionUser: AuthUser | null;
  session: AuthSessionInfo | null;
  setTenantSlug: (slug: string) => void;
  setReleaseStatus: (next: PublicSiteReleaseStatus) => void;
  refreshReleaseStatus: () => Promise<void>;
  can: (permission: string) => boolean;
  hasAnyPermission: (permissions: readonly string[]) => boolean;
  hasFeature: (feature: PlanFeature) => boolean;
  refreshWorkspace: () => Promise<void>;
  retryWorkspace: () => void;
  signIn: (email: string, password: string) => Promise<SignInResponse>;
  signUp: (payload: SignUpPayload) => Promise<SignInResponse>;
  signOut: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);
const STORAGE_KEY = "velora:active-tenant-slug";

function readStoredSlug(): string {
  if (typeof window === "undefined") return DEFAULT_TENANT_SLUG;
  try {
    return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_TENANT_SLUG;
  } catch {
    return DEFAULT_TENANT_SLUG;
  }
}

export function TenantProvider({ children }: { children: ReactNode }) {
  const [tenantSlug, setTenantSlugState] = useState<string>(readStoredSlug);
  const [tenants, setTenants] = useState<TenantWorkspace[]>([]);
  const [members, setMembers] = useState<TenantMember[]>([]);
  const [currentActor, setCurrentActor] = useState<CurrentActor | null>(null);
  const [entitlements, setEntitlements] =
    useState<WorkspaceEntitlements | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [releaseStatus, setReleaseStatus] =
    useState<PublicSiteReleaseStatus | null>(null);
  const [releaseLoaded, setReleaseLoaded] = useState(false);
  const [bootstrapTick, setBootstrapTick] = useState(0);
  const [sessionUser, setSessionUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSessionInfo | null>(null);

  const loadedWorkspaceSlugRef = useRef<string | null>(null);
  const pendingActorRef = useRef<{
    slug: string;
    promise: Promise<CurrentActor>;
  } | null>(null);

  const setTenantSlug = useCallback((slug: string) => {
    setWorkspaceError(null);
    if (loadedWorkspaceSlugRef.current && loadedWorkspaceSlugRef.current !== slug) {
      loadedWorkspaceSlugRef.current = null;
      setCurrentActor(null);
      setMembers([]);
      setEntitlements(null);
    }
    setTenantSlugState(slug);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, slug);
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }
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

    void fetchWorkspaceEntitlements(slug, { skipAuthRedirect: true })
      .then((workspaceEntitlements) => {
        if (loadedWorkspaceSlugRef.current === slug) {
          setEntitlements(workspaceEntitlements);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    const initialSlug = readStoredSlug();

    fetchPublicReleaseStatus()
      .then((status) => {
        if (!active) return;
        setReleaseStatus(status);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setReleaseLoaded(true);
      });

    // Start the critical actor check alongside the session check so first paint
    // never waits on slower member list or billing quota aggregations.
    const earlyActor = requestActor(initialSlug).catch(() => null);

    fetchAuthSession()
      .then(async (data) => {
        if (!active) return;
        setWorkspaceError(null);
        setSessionUser(data.user);
        setSession(data.session);
        setTenants(data.workspaces);
        setAuthStatus("authenticated");

        const stored = readStoredSlug();
        const nextSlug =
          data.workspaces.find((workspace) => workspace.slug === stored)
            ?.slug ??
          data.workspaces[0]?.slug ??
          DEFAULT_TENANT_SLUG;
        setTenantSlug(nextSlug);

        if (nextSlug === initialSlug) {
          const actor = await earlyActor;
          if (active && actor) {
            applyActor(initialSlug, actor);
          }
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const status = (error as Partial<ApiError>)?.status;
        if (status === 401 || status === 403) {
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
        setWorkspaceError(
          getErrorMessage(
            error,
            "Could not reach the server to load your workspace. Please try again.",
            "Không thể kết nối máy chủ để tải không gian làm việc. Vui lòng thử lại.",
          ),
        );
      });

    return () => {
      active = false;
    };
  }, [applyActor, bootstrapTick, requestActor, setTenantSlug]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    if (loadedWorkspaceSlugRef.current === tenantSlug) return;

    let active = true;
    requestActor(tenantSlug)
      .then((actor) => {
        if (!active) return;
        applyActor(tenantSlug, actor);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const status = (error as Partial<ApiError>)?.status;
        if (status === 401 || status === 403) {
          loadedWorkspaceSlugRef.current = null;
          setWorkspaceError(null);
          setCurrentActor(null);
          setAuthStatus("unauthenticated");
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
  }, [applyActor, authStatus, bootstrapTick, requestActor, tenantSlug]);

  const retryWorkspace = useCallback(() => {
    invalidateApiCache();
    loadedWorkspaceSlugRef.current = null;
    pendingActorRef.current = null;
    setWorkspaceError(null);
    setBootstrapTick((n) => n + 1);
  }, []);

  const refreshReleaseStatus = useCallback(async () => {
    const status = await fetchPublicReleaseStatus();
    setReleaseStatus(status);
    setReleaseLoaded(true);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    invalidateApiCache();
    const data = await fetchAuthSession();
    setSessionUser(data.user);
    setSession(data.session);
    setTenants(data.workspaces);

    const nextSlug = data.workspaces.some(
      (workspace) => workspace.slug === tenantSlug,
    )
      ? tenantSlug
      : (data.workspaces[0]?.slug ?? DEFAULT_TENANT_SLUG);

    if (nextSlug !== tenantSlug) {
      setTenantSlug(nextSlug);
    }

    const actor = await loadActor(nextSlug);
    applyActor(nextSlug, actor);
  }, [applyActor, loadActor, setTenantSlug, tenantSlug]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setWorkspaceError(null);
      const result = await signInRequest({ email, password });
      setSessionUser(result.user);
      setSession(result.session);
      setTenants(result.workspaces);
      setAuthStatus("authenticated");
      setTenantSlug(result.tenantSlug);

      const actor = await loadActor(result.tenantSlug);
      applyActor(result.tenantSlug, actor);
      return result;
    },
    [applyActor, loadActor, setTenantSlug],
  );

  const signUp = useCallback(
    async (payload: SignUpPayload) => {
      setWorkspaceError(null);
      const result = await signUpRequest(payload);
      setSessionUser(result.user);
      setSession(result.session);
      setTenants(result.workspaces);
      setAuthStatus("authenticated");
      setTenantSlug(result.tenantSlug);

      const actor = await loadActor(result.tenantSlug);
      applyActor(result.tenantSlug, actor);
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
      loadedWorkspaceSlugRef.current = null;
      pendingActorRef.current = null;
      setWorkspaceError(null);
      setAuthStatus("unauthenticated");
      setSessionUser(null);
      setSession(null);
      setTenants([]);
      setMembers([]);
      setCurrentActor(null);
      setEntitlements(null);
    }
  }, []);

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
      authStatus,
      workspaceError,
      releaseStatus,
      releaseLoaded,
      sessionUser,
      session,
      setTenantSlug,
      setReleaseStatus,
      refreshReleaseStatus,
      can,
      hasAnyPermission,
      hasFeature,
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
      hasAnyPermission,
      hasFeature,
      members,
      refreshReleaseStatus,
      refreshWorkspace,
      releaseLoaded,
      releaseStatus,
      retryWorkspace,
      session,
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
