"use client";

import { OverlayHost } from "@ui-sdk/react/overlays";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  apiFetch,
  DEFAULT_TENANT_SLUG,
  setActiveActorUserId,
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
  preferredLocale: string | null;
  baseRole: string;
  status: string;
  organizationRoleId: string | null;
  roleName: string;
  roleSlug: string;
  isSystemRole: boolean;
  permissions: string[];
}

interface TenantContextValue {
  tenantSlug: string;
  activeTenant: TenantWorkspace | null;
  tenants: TenantWorkspace[];
  members: TenantMember[];
  activeUserId: string | null;
  currentActor: CurrentActor | null;
  setTenantSlug: (slug: string, userIdOverride?: string | null) => void;
  setActiveUserId: (userId: string) => void;
  can: (permission: string) => boolean;
  hasAnyPermission: (permissions: readonly string[]) => boolean;
  refreshWorkspace: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);
const STORAGE_KEY = "velora:active-tenant-slug";

function userStorageKey(slug: string): string {
  return `velora:active-user:${slug}`;
}

export function TenantProvider({ children }: { children: ReactNode }) {
  const [tenantSlug, setTenantSlugState] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_TENANT_SLUG;
    return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_TENANT_SLUG;
  });
  const [activeUserId, setActiveUserIdState] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const slug =
      window.localStorage.getItem(STORAGE_KEY) || DEFAULT_TENANT_SLUG;
    return window.localStorage.getItem(userStorageKey(slug));
  });
  const [tenants, setTenants] = useState<TenantWorkspace[]>([]);
  const [members, setMembers] = useState<TenantMember[]>([]);
  const [currentActor, setCurrentActor] = useState<CurrentActor | null>(null);

  const setTenantSlug = useCallback(
    (slug: string, userIdOverride?: string | null) => {
      setTenantSlugState(slug);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, slug);
        const nextUser =
          userIdOverride !== undefined
            ? userIdOverride
            : window.localStorage.getItem(userStorageKey(slug));
        if (nextUser) {
          window.localStorage.setItem(userStorageKey(slug), nextUser);
        }
        setActiveActorUserId(nextUser);
        setActiveUserIdState(nextUser);
      }
    },
    [],
  );

  const setActiveUserId = useCallback(
    (userId: string) => {
      setActiveActorUserId(userId);
      setActiveUserIdState(userId);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(userStorageKey(tenantSlug), userId);
      }
    },
    [tenantSlug],
  );

  const loadWorkspace = useCallback(
    async (slug: string, requestedUserId: string | null) => {
      const [workspaceList, memberList] = await Promise.all([
        apiFetch<TenantWorkspace[]>("/api/tenants", { skipTenantHeader: true }),
        apiFetch<TenantMember[]>("/api/tenants/members", {
          tenantSlug: slug,
          skipUserHeader: true,
        }).catch(() => []),
      ]);

      const activeMembers = memberList.filter(
        (m) => !m.status || m.status === "ACTIVE",
      );
      const validRequested =
        requestedUserId &&
        activeMembers.some((m) => m.userId === requestedUserId)
          ? requestedUserId
          : (activeMembers.find((m) => m.role === "OWNER")?.userId ??
            activeMembers[0]?.userId ??
            null);

      setActiveActorUserId(validRequested);
      if (typeof window !== "undefined" && validRequested) {
        window.localStorage.setItem(userStorageKey(slug), validRequested);
      }

      const actor = validRequested
        ? await apiFetch<CurrentActor>("/api/organization/me", {
            tenantSlug: slug,
            userId: validRequested,
          }).catch(() => null)
        : null;

      return { workspaceList, memberList, validRequested, actor };
    },
    [],
  );

  const refreshWorkspace = useCallback(async () => {
    try {
      const { workspaceList, memberList, validRequested, actor } =
        await loadWorkspace(tenantSlug, activeUserId);
      setTenants(workspaceList);
      setMembers(memberList);
      setActiveUserIdState(validRequested);
      setCurrentActor(actor);

      if (
        workspaceList.length > 0 &&
        !workspaceList.some((w) => w.slug === tenantSlug)
      ) {
        setTenantSlug(workspaceList[0].slug);
      }
    } catch {
      // Keep UI functional even if API is momentarily offline
    }
  }, [activeUserId, loadWorkspace, setTenantSlug, tenantSlug]);

  useEffect(() => {
    let active = true;
    loadWorkspace(tenantSlug, activeUserId)
      .then(({ workspaceList, memberList, validRequested, actor }) => {
        if (!active) return;
        setTenants(workspaceList);
        setMembers(memberList);
        if (validRequested !== activeUserId) {
          setActiveUserIdState(validRequested);
        }
        setCurrentActor(actor);
      })
      .catch(() => {
        // Offline tolerance
      });
    return () => {
      active = false;
    };
  }, [activeUserId, loadWorkspace, tenantSlug]);

  const activeTenant = useMemo(
    () => tenants.find((t) => t.slug === tenantSlug) ?? null,
    [tenants, tenantSlug],
  );

  const permissionSet = useMemo(
    () => new Set(currentActor?.permissions ?? []),
    [currentActor],
  );

  const can = useCallback(
    (permission: string) => {
      if (!currentActor) return true;
      if (currentActor.baseRole === "OWNER") return true;
      return permissionSet.has(permission);
    },
    [currentActor, permissionSet],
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
      activeUserId,
      currentActor,
      setTenantSlug,
      setActiveUserId,
      can,
      hasAnyPermission,
      refreshWorkspace,
    }),
    [
      tenantSlug,
      activeTenant,
      tenants,
      members,
      activeUserId,
      currentActor,
      setTenantSlug,
      setActiveUserId,
      can,
      hasAnyPermission,
      refreshWorkspace,
    ],
  );

  return (
    <TenantContext.Provider value={value}>
      <I18nProvider
        orgLocale={activeTenant?.defaultLocale}
        userLocale={currentActor?.preferredLocale}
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
