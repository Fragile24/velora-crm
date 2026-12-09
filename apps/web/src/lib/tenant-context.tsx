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
} from "@/features/auth/auth.api";
import type {
  AuthSessionInfo,
  AuthUser,
  SignInResponse,
} from "@/features/auth/auth.types";
import {
  apiFetch,
  DEFAULT_TENANT_SLUG,
  invalidateApiCache,
  type ApiError,
} from "./api-client";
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
  authStatus: AuthStatus;
  sessionUser: AuthUser | null;
  session: AuthSessionInfo | null;
  setTenantSlug: (slug: string) => void;
  can: (permission: string) => boolean;
  hasAnyPermission: (permissions: readonly string[]) => boolean;
  refreshWorkspace: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<SignInResponse>;
  signOut: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);
const STORAGE_KEY = "velora:active-tenant-slug";

function readStoredSlug(): string {
  if (typeof window === "undefined") return DEFAULT_TENANT_SLUG;
  return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_TENANT_SLUG;
}

export function TenantProvider({ children }: { children: ReactNode }) {
  const [tenantSlug, setTenantSlugState] = useState<string>(readStoredSlug);
  const [tenants, setTenants] = useState<TenantWorkspace[]>([]);
  const [members, setMembers] = useState<TenantMember[]>([]);
  const [currentActor, setCurrentActor] = useState<CurrentActor | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [sessionUser, setSessionUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSessionInfo | null>(null);

  const setTenantSlug = useCallback((slug: string) => {
    setTenantSlugState(slug);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, slug);
    }
  }, []);

  const loadWorkspace = useCallback(async (slug: string) => {
    const [memberList, actor] = await Promise.all([
      apiFetch<TenantMember[]>("/api/tenants/members", {
        tenantSlug: slug,
        skipAuthRedirect: true,
      }).catch(() => [] as TenantMember[]),
      apiFetch<CurrentActor>("/api/organization/me", {
        tenantSlug: slug,
        skipAuthRedirect: true,
      }),
    ]);
    return { memberList, actor };
  }, []);

  const loadedWorkspaceSlugRef = useRef<string | null>(null);
  const pendingWorkspaceRef = useRef<{
    slug: string;
    promise: Promise<{ memberList: TenantMember[]; actor: CurrentActor }>;
  } | null>(null);

  const requestWorkspace = useCallback(
    (slug: string) => {
      if (pendingWorkspaceRef.current?.slug === slug) {
        return pendingWorkspaceRef.current.promise;
      }
      const promise = loadWorkspace(slug).finally(() => {
        if (pendingWorkspaceRef.current?.slug === slug) {
          pendingWorkspaceRef.current = null;
        }
      });
      pendingWorkspaceRef.current = { slug, promise };
      return promise;
    },
    [loadWorkspace],
  );

  const applyWorkspace = useCallback(
    (slug: string, workspace: { memberList: TenantMember[]; actor: CurrentActor }) => {
      setMembers(workspace.memberList);
      setCurrentActor(workspace.actor);
      loadedWorkspaceSlugRef.current = slug;
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const initialSlug = readStoredSlug();

    // Start the workspace request alongside the session check so first paint
    // waits for one round trip instead of two sequential ones.
    const earlyWorkspace = requestWorkspace(initialSlug).catch(() => null);

    fetchAuthSession()
      .then(async (data) => {
        if (!active) return;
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
          const workspace = await earlyWorkspace;
          if (active && workspace) {
            applyWorkspace(initialSlug, workspace);
          }
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus("unauthenticated");
        setSessionUser(null);
        setSession(null);
        setTenants([]);
        setMembers([]);
        setCurrentActor(null);
      });

    return () => {
      active = false;
    };
  }, [applyWorkspace, requestWorkspace, setTenantSlug]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    if (loadedWorkspaceSlugRef.current === tenantSlug) return;

    let active = true;
    requestWorkspace(tenantSlug)
      .then((workspace) => {
        if (!active) return;
        applyWorkspace(tenantSlug, workspace);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const status = (error as Partial<ApiError>).status;
        if (status === 401 || status === 403) {
          setAuthStatus("unauthenticated");
        }
      });

    return () => {
      active = false;
    };
  }, [applyWorkspace, authStatus, requestWorkspace, tenantSlug]);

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

    const workspace = await loadWorkspace(nextSlug);
    applyWorkspace(nextSlug, workspace);
  }, [applyWorkspace, loadWorkspace, setTenantSlug, tenantSlug]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await signInRequest({ email, password });
      setSessionUser(result.user);
      setSession(result.session);
      setTenants(result.workspaces);
      setAuthStatus("authenticated");
      setTenantSlug(result.tenantSlug);

      const workspace = await loadWorkspace(result.tenantSlug);
      applyWorkspace(result.tenantSlug, workspace);
      return result;
    },
    [applyWorkspace, loadWorkspace, setTenantSlug],
  );

  const signOut = useCallback(async () => {
    try {
      await signOutRequest();
    } finally {
      invalidateApiCache();
      loadedWorkspaceSlugRef.current = null;
      setAuthStatus("unauthenticated");
      setSessionUser(null);
      setSession(null);
      setTenants([]);
      setMembers([]);
      setCurrentActor(null);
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

  const value = useMemo<TenantContextValue>(
    () => ({
      tenantSlug,
      activeTenant,
      tenants,
      members,
      currentActor,
      authStatus,
      sessionUser,
      session,
      setTenantSlug,
      can,
      hasAnyPermission,
      refreshWorkspace,
      signIn,
      signOut,
    }),
    [
      activeTenant,
      authStatus,
      can,
      currentActor,
      hasAnyPermission,
      members,
      refreshWorkspace,
      session,
      sessionUser,
      setTenantSlug,
      signIn,
      signOut,
      tenantSlug,
      tenants,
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
