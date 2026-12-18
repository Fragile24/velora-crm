"use client";

import {
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  TabsTabIcon,
} from "@ui-sdk/react/tabs";
import {
  Building2Icon,
  CreditCardIcon,
  GlobeIcon,
  HistoryIcon,
  MailPlusIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { invalidateApiCache, peekApiCache } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchOrganizationRoles,
  fetchOrganizationSettings,
} from "../organization.api";
import { getSystemRoleLabel } from "../organization.i18n";
import type {
  OrganizationRole,
  OrganizationSettings,
  PermissionGroup,
} from "../organization.types";
import { GeneralSettingsPanel } from "./general-settings-panel";

const BillingPanel = dynamic(
  () =>
    import("@/features/billing/components/billing-panel").then(
      (m) => m.BillingPanel,
    ),
  { ssr: false },
);
const AuditLogPanel = dynamic(
  () => import("./audit-log-panel").then((m) => m.AuditLogPanel),
  { ssr: false },
);
const InvitationsPanel = dynamic(
  () => import("./invitations-panel").then((m) => m.InvitationsPanel),
  { ssr: false },
);
const LocalizationPanel = dynamic(
  () => import("./localization-panel").then((m) => m.LocalizationPanel),
  { ssr: false },
);
const MembersPanel = dynamic(
  () => import("./members-panel").then((m) => m.MembersPanel),
  { ssr: false },
);
const RolesRbacPanel = dynamic(
  () => import("./roles-rbac-panel").then((m) => m.RolesRbacPanel),
  { ssr: false },
);

const VALID_TABS = new Set([
  "general",
  "members",
  "invitations",
  "roles",
  "billing",
  "localization",
  "audit",
]);

export function OrganizationWorkspace() {
  const searchParams = useSearchParams();
  const { tenantSlug, currentActor, entitlements, can } = useTenant();
  const { t, tr, locale } = useI18n();
  const canReadOrganization = can("organization:read");
  const canReadMembers = can("members:read");
  const canReadInvitations = can("invitations:read");
  const canReadRoles = can("roles:read");
  const canReadBilling = can("billing:read");
  const canReadAudit = can("audit:read");
  const isTabAllowed = (tab: string) => {
    if (tab === "general" || tab === "localization") return canReadOrganization;
    if (tab === "members") return canReadMembers;
    if (tab === "invitations") return canReadInvitations;
    if (tab === "roles") return canReadRoles;
    if (tab === "billing") return canReadBilling;
    if (tab === "audit") return canReadAudit;
    return VALID_TABS.has(tab);
  };
  const fallbackTab =
    ["general", "members", "invitations", "roles", "billing", "localization", "audit"].find(
      isTabAllowed,
    ) ?? "general";

  const requestedParam = searchParams.get("tab");
  const requestedTab =
    requestedParam && VALID_TABS.has(requestedParam)
      ? requestedParam
      : fallbackTab;
  const [activeTab, setActiveTab] = useState<string>(
    isTabAllowed(requestedTab) ? requestedTab : fallbackTab,
  );
  const [lastRequestedParam, setLastRequestedParam] = useState(requestedParam);
  if (requestedParam !== lastRequestedParam) {
    setLastRequestedParam(requestedParam);
    if (
      requestedParam &&
      VALID_TABS.has(requestedParam) &&
      isTabAllowed(requestedParam)
    ) {
      setActiveTab(requestedParam);
    }
  }
  const effectiveTab = isTabAllowed(activeTab) ? activeTab : fallbackTab;
  const [settings, setSettings] = useState<OrganizationSettings | null>(
    () =>
      peekApiCache<OrganizationSettings>(
        "/api/organization/settings",
        tenantSlug,
      ) ?? null,
  );
  const [roles, setRoles] = useState<OrganizationRole[]>(
    () =>
      peekApiCache<{ roles: OrganizationRole[]; catalog: PermissionGroup[] }>(
        "/api/organization/roles",
        tenantSlug,
      )?.roles ?? [],
  );
  const [catalog, setCatalog] = useState<PermissionGroup[]>(
    () =>
      peekApiCache<{ roles: OrganizationRole[]; catalog: PermissionGroup[] }>(
        "/api/organization/roles",
        tenantSlug,
      )?.catalog ?? [],
  );
  const [loading, setLoading] = useState(() => {
    const shouldLoadRoles = canReadRoles || canReadMembers || canReadInvitations;
    if (canReadOrganization) return !settings;
    return shouldLoadRoles;
  });
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const loadOrganization = useCallback(async () => {
    invalidateApiCache(["/api/organization"]);
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const shouldLoadRoles = canReadRoles || canReadMembers || canReadInvitations;
    if (!canReadOrganization && !shouldLoadRoles) {
      return;
    }
    Promise.all([
      canReadOrganization
        ? fetchOrganizationSettings(tenantSlug)
        : Promise.resolve(null),
      shouldLoadRoles
        ? fetchOrganizationRoles(tenantSlug).catch(() => ({
            roles: [],
            catalog: [],
          }))
        : Promise.resolve({ roles: [], catalog: [] }),
    ])
      .then(([settingsData, rolesData]) => {
        if (!active) return;
        if (settingsData) setSettings(settingsData);
        setRoles(rolesData.roles);
        setCatalog(rolesData.catalog);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          getErrorMessage(
            err,
            "Failed to load organization settings.",
            "Không thể tải cài đặt tổ chức.",
          ),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    tenantSlug,
    currentActor?.userId,
    refreshTick,
    canReadOrganization,
    canReadRoles,
    canReadMembers,
    canReadInvitations,
  ]);

  const handleTabChange = (next: string | null) => {
    if (!next || !isTabAllowed(next)) return;
    setActiveTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      window.history.replaceState(null, "", url);
    }
  };

  const activeLocaleMeta = SUPPORTED_LOCALES.find((l) => l.code === locale);

  return (
    <div className="flex w-full flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {t("org.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t("org.subtitle")}</p>
        </div>

        {currentActor ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
            <ShieldCheckIcon
              className="h-4 w-4 text-blue-700"
              aria-hidden="true"
            />
            <span className="text-slate-500">{t("header.signedInAs")}:</span>
            <span className="font-semibold text-slate-900">
              {currentActor.name}
            </span>
            <span className="rounded bg-blue-50 px-1.5 py-0.5 font-medium text-blue-800">
              {getSystemRoleLabel(
                {
                  slug: currentActor.roleSlug,
                  baseRole: currentActor.baseRole,
                  isSystem: currentActor.isSystemRole,
                  name: currentActor.roleName,
                },
                locale,
              )}
            </span>
          </div>
        ) : null}
      </header>

      {settings ? (
        <section
          aria-label={tr("Organization summary", "Tóm tắt tổ chức")}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">
              {t("org.stats.activeMembers")}
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
              {settings.stats.activeMembers}
              {entitlements?.limits.maxMembers !== null &&
              entitlements?.limits.maxMembers !== undefined ? (
                <span className="ml-1 text-sm font-normal text-slate-500">
                  / {entitlements.limits.maxMembers}
                </span>
              ) : null}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">
              {t("org.stats.pendingInvites")}
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">
              {settings.stats.pendingInvitations}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">
              {t("org.stats.customRoles")}
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">
              {settings.stats.customRoles}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">
              {t("org.stats.language")}
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {activeLocaleMeta?.nativeName ?? locale}
            </p>
          </div>
        </section>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              void loadOrganization();
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-300 bg-white px-2.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <RefreshCwIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{locale === "vi" ? "Thử lại" : "Try again"}</span>
          </button>
        </div>
      ) : null}

      {loading && canReadOrganization && !settings ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          {t("common.loading")}
        </div>
      ) : (
        <Tabs
          value={effectiveTab}
          onValueChange={handleTabChange}
          activation="manual"
          className="space-y-5"
        >
          <TabsList
            aria-label={tr(
              "Organization settings sections",
              "Các mục cài đặt tổ chức",
            )}
            className="org-tablist flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-slate-200"
          >
            {canReadOrganization ? (
              <TabsTab value="general" className="org-tab">
                <TabsTabIcon>
                  <Building2Icon className="h-4 w-4" aria-hidden="true" />
                </TabsTabIcon>
                {t("org.tabs.general")}
              </TabsTab>
            ) : null}
            {canReadMembers ? (
              <TabsTab value="members" className="org-tab">
                <TabsTabIcon>
                  <UsersIcon className="h-4 w-4" aria-hidden="true" />
                </TabsTabIcon>
                {t("org.tabs.members")}
              </TabsTab>
            ) : null}
            {canReadInvitations ? (
              <TabsTab value="invitations" className="org-tab">
                <TabsTabIcon>
                  <MailPlusIcon className="h-4 w-4" aria-hidden="true" />
                </TabsTabIcon>
                {t("org.tabs.invitations")}
              </TabsTab>
            ) : null}
            {canReadRoles ? (
              <TabsTab value="roles" className="org-tab">
                <TabsTabIcon>
                  <ShieldCheckIcon className="h-4 w-4" aria-hidden="true" />
                </TabsTabIcon>
                {t("org.tabs.roles")}
              </TabsTab>
            ) : null}
            {canReadBilling ? (
              <TabsTab value="billing" className="org-tab">
                <TabsTabIcon>
                  <CreditCardIcon className="h-4 w-4" aria-hidden="true" />
                </TabsTabIcon>
                {t("org.tabs.billing")}
              </TabsTab>
            ) : null}
            {canReadOrganization ? (
              <TabsTab value="localization" className="org-tab">
                <TabsTabIcon>
                  <GlobeIcon className="h-4 w-4" aria-hidden="true" />
                </TabsTabIcon>
                {t("org.tabs.localization")}
              </TabsTab>
            ) : null}
            {canReadAudit ? (
              <TabsTab value="audit" className="org-tab">
                <TabsTabIcon>
                  <HistoryIcon className="h-4 w-4" aria-hidden="true" />
                </TabsTabIcon>
                {t("org.tabs.audit")}
              </TabsTab>
            ) : null}
          </TabsList>

          {canReadOrganization && settings ? (
            <TabsPanel value="general">
              <GeneralSettingsPanel
                key={`${settings.id}:${settings.updatedAt}`}
                settings={settings}
                onUpdated={(next) => setSettings(next)}
              />
            </TabsPanel>
          ) : null}

          {canReadMembers ? (
            <TabsPanel value="members">
              <MembersPanel
                roles={roles}
                onDataChanged={() => void loadOrganization()}
              />
            </TabsPanel>
          ) : null}

          {canReadInvitations ? (
            <TabsPanel value="invitations">
              <InvitationsPanel
                roles={roles}
                onDataChanged={() => void loadOrganization()}
              />
            </TabsPanel>
          ) : null}

          {canReadRoles ? (
            <TabsPanel value="roles">
              <RolesRbacPanel
                roles={roles}
                catalog={catalog}
                onRefresh={loadOrganization}
              />
            </TabsPanel>
          ) : null}

          {canReadBilling ? (
            <TabsPanel value="billing">
              <BillingPanel />
            </TabsPanel>
          ) : null}

          {canReadOrganization && settings ? (
            <TabsPanel value="localization">
              <LocalizationPanel
                key={`${settings.id}:${settings.updatedAt}`}
                settings={settings}
                onUpdated={(next) => setSettings(next)}
              />
            </TabsPanel>
          ) : null}

          {canReadAudit ? (
            <TabsPanel value="audit">
              <AuditLogPanel />
            </TabsPanel>
          ) : null}
        </Tabs>
      )}
    </div>
  );
}
