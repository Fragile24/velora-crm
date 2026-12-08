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
import { apiFetch, DEFAULT_TENANT_SLUG } from "./api-client";

export interface TenantWorkspace {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
}

export interface TenantMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
}

interface TenantContextValue {
  tenantSlug: string;
  activeTenant: TenantWorkspace | null;
  tenants: TenantWorkspace[];
  members: TenantMember[];
  setTenantSlug: (slug: string) => void;
  refreshWorkspace: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);
const STORAGE_KEY = "velora:active-tenant-slug";

export function TenantProvider({ children }: { children: ReactNode }) {
  const [tenantSlug, setTenantSlugState] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_TENANT_SLUG;
    return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_TENANT_SLUG;
  });
  const [tenants, setTenants] = useState<TenantWorkspace[]>([]);
  const [members, setMembers] = useState<TenantMember[]>([]);

  const setTenantSlug = useCallback((slug: string) => {
    setTenantSlugState(slug);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, slug);
    }
  }, []);

  const refreshWorkspace = useCallback(async () => {
    try {
      const [workspaceList, memberList] = await Promise.all([
        apiFetch<TenantWorkspace[]>("/api/tenants", { skipTenantHeader: true }),
        apiFetch<TenantMember[]>("/api/tenants/members", { tenantSlug }).catch(
          () => [],
        ),
      ]);
      setTenants(workspaceList);
      setMembers(memberList);

      if (
        workspaceList.length > 0 &&
        !workspaceList.some((w) => w.slug === tenantSlug)
      ) {
        setTenantSlug(workspaceList[0].slug);
      }
    } catch {
      // Keep UI functional even if API is momentarily offline
    }
  }, [setTenantSlug, tenantSlug]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<TenantWorkspace[]>("/api/tenants", { skipTenantHeader: true }),
      apiFetch<TenantMember[]>("/api/tenants/members", { tenantSlug }).catch(
        () => [],
      ),
    ])
      .then(([workspaceList, memberList]) => {
        if (!active) return;
        setTenants(workspaceList);
        setMembers(memberList);
      })
      .catch(() => {
        // Offline tolerance
      });
    return () => {
      active = false;
    };
  }, [tenantSlug]);

  const activeTenant = useMemo(
    () => tenants.find((t) => t.slug === tenantSlug) ?? null,
    [tenants, tenantSlug],
  );

  const value = useMemo<TenantContextValue>(
    () => ({
      tenantSlug,
      activeTenant,
      tenants,
      members,
      setTenantSlug,
      refreshWorkspace,
    }),
    [
      tenantSlug,
      activeTenant,
      tenants,
      members,
      setTenantSlug,
      refreshWorkspace,
    ],
  );

  return (
    <TenantContext.Provider value={value}>
      {children}
      <OverlayHost />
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
