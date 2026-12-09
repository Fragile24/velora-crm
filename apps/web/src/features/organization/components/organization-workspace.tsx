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
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { invalidateApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchOrganizationRoles,
  fetchOrganizationSettings,
} from "../organization.api";
import type {
  OrganizationRole,
  OrganizationSettings,
  PermissionGroup,
} from "../organization.types";
import { BillingPanel } from "@/features/billing/components/billing-panel";
import { AuditLogPanel } from "./audit-log-panel";
import { GeneralSettingsPanel } from "./general-settings-panel";
import { InvitationsPanel } from "./invitations-panel";
import { LocalizationPanel } from "./localization-panel";
import { MembersPanel } from "./members-panel";
import { RolesRbacPanel } from "./roles-rbac-panel";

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
  const { tenantSlug, currentActor, can } = useTenant();
  const { t, locale } = useI18n();
  const canReadBilling = can("billing:read");

  const initialTab = searchParams.get("tab");
  const requestedTab =
    initialTab && VALID_TABS.has(initialTab) ? initialTab : "general";
  const [activeTab, setActiveTab] = useState<string>(
    requestedTab === "billing" && !canReadBilling ? "general" : requestedTab,
  );
  const [settings, setSettings] = useState<OrganizationSettings | null>(null);
  const [roles, setRoles] = useState<OrganizationRole[]>([]);
  const [catalog, setCatalog] = useState<PermissionGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const loadOrganization = useCallback(async () => {
    invalidateApiCache();
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchOrganizationSettings(tenantSlug),
      fetchOrganizationRoles(tenantSlug).catch(() => ({
        roles: [],
        catalog: [],
      })),
    ])
      .then(([settingsData, rolesData]) => {
        if (!active) return;
        setSettings(settingsData);
        setRoles(rolesData.roles);
        setCatalog(rolesData.catalog);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load organization settings",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tenantSlug, currentActor?.userId, refreshTick]);

  const handleTabChange = (next: string | null) => {
    if (!next || !VALID_TABS.has(next)) return;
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
              {currentActor.roleName}
            </span>
          </div>
        ) : null}
      </header>

      {settings ? (
        <section
          aria-label="Organization summary"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">
              {t("org.stats.activeMembers")}
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">
              {settings.stats.activeMembers}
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
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {loading && !settings ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          {t("common.loading")}
        </div>
      ) : settings ? (
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          activation="manual"
          className="space-y-5"
        >
          <TabsList
            aria-label="Organization settings sections"
            className="org-tablist flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-slate-200"
          >
            <TabsTab value="general" className="org-tab">
              <TabsTabIcon>
                <Building2Icon className="h-4 w-4" aria-hidden="true" />
              </TabsTabIcon>
              {t("org.tabs.general")}
            </TabsTab>
            <TabsTab value="members" className="org-tab">
              <TabsTabIcon>
                <UsersIcon className="h-4 w-4" aria-hidden="true" />
              </TabsTabIcon>
              {t("org.tabs.members")}
            </TabsTab>
            <TabsTab value="invitations" className="org-tab">
              <TabsTabIcon>
                <MailPlusIcon className="h-4 w-4" aria-hidden="true" />
              </TabsTabIcon>
              {t("org.tabs.invitations")}
            </TabsTab>
            <TabsTab value="roles" className="org-tab">
              <TabsTabIcon>
                <ShieldCheckIcon className="h-4 w-4" aria-hidden="true" />
              </TabsTabIcon>
              {t("org.tabs.roles")}
            </TabsTab>
            {canReadBilling ? (
              <TabsTab value="billing" className="org-tab">
                <TabsTabIcon>
                  <CreditCardIcon className="h-4 w-4" aria-hidden="true" />
                </TabsTabIcon>
                {t("org.tabs.billing")}
              </TabsTab>
            ) : null}
            <TabsTab value="localization" className="org-tab">
              <TabsTabIcon>
                <GlobeIcon className="h-4 w-4" aria-hidden="true" />
              </TabsTabIcon>
              {t("org.tabs.localization")}
            </TabsTab>
            <TabsTab value="audit" className="org-tab">
              <TabsTabIcon>
                <HistoryIcon className="h-4 w-4" aria-hidden="true" />
              </TabsTabIcon>
              {t("org.tabs.audit")}
            </TabsTab>
          </TabsList>

          <TabsPanel value="general">
            <GeneralSettingsPanel
              key={`${settings.id}:${settings.updatedAt}`}
              settings={settings}
              onUpdated={(next) => setSettings(next)}
            />
          </TabsPanel>

          <TabsPanel value="members">
            <MembersPanel
              roles={roles}
              onDataChanged={() => void loadOrganization()}
            />
          </TabsPanel>

          <TabsPanel value="invitations">
            <InvitationsPanel
              roles={roles}
              onDataChanged={() => void loadOrganization()}
            />
          </TabsPanel>

          <TabsPanel value="roles">
            <RolesRbacPanel
              roles={roles}
              catalog={catalog}
              onRefresh={loadOrganization}
            />
          </TabsPanel>

          {canReadBilling ? (
            <TabsPanel value="billing">
              <BillingPanel />
            </TabsPanel>
          ) : null}

          <TabsPanel value="localization">
            <LocalizationPanel
              key={`${settings.id}:${settings.updatedAt}`}
              settings={settings}
              onUpdated={(next) => setSettings(next)}
            />
          </TabsPanel>

          <TabsPanel value="audit">
            <AuditLogPanel />
          </TabsPanel>
        </Tabs>
      ) : null}
    </div>
  );
}
