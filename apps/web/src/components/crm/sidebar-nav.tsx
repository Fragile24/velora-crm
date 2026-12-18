"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import {
  BarChart3Icon,
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarDaysIcon,
  ContactIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  ListTodoIcon,
  MegaphoneIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
  UsersRoundIcon,
  WrenchIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback } from "react";
import { prefetchApi } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";
import { useTenant } from "@/lib/tenant-context";

const DEFAULT_LIST_QUERY = "page=1&pageSize=25&sortBy=createdAt&sortOrder=desc";

const ROUTE_PREFETCH_PATHS: Record<string, readonly string[]> = {
  "/": ["/api/analytics/home"],
  "/analytics": ["/api/analytics/dashboards", "/api/analytics/catalog"],
  "/documents": [`/api/documents?${DEFAULT_LIST_QUERY}`],
  "/leads": [`/api/leads?${DEFAULT_LIST_QUERY}`],
  "/contacts": [`/api/contacts?${DEFAULT_LIST_QUERY}`],
  "/accounts": [`/api/accounts?${DEFAULT_LIST_QUERY}`],
  "/deals": [`/api/deals?${DEFAULT_LIST_QUERY}`],
  "/tasks": [`/api/tasks?${DEFAULT_LIST_QUERY}`],
  "/meetings": [`/api/meetings?${DEFAULT_LIST_QUERY}`],
  "/calls": [`/api/calls?${DEFAULT_LIST_QUERY}`],
  "/campaigns": [`/api/campaigns?${DEFAULT_LIST_QUERY}`],
  "/organization": ["/api/organization/settings", "/api/organization/roles"],
};

export interface NavItemDef {
  href: string;
  labelKey: TranslationKey;
  icon: typeof LayoutDashboardIcon;
  platformAdminOnly?: boolean;
  requiredPermissions?: readonly string[];
  feature?: "campaigns";
}

export interface NavGroupDef {
  id: string;
  labelKey: TranslationKey;
  items: readonly NavItemDef[];
}

export const SIDEBAR_NAV_GROUPS: readonly NavGroupDef[] = [
  {
    id: "workspace",
    labelKey: "nav.group.workspace",
    items: [
      { href: "/", labelKey: "nav.overview", icon: LayoutDashboardIcon },
      {
        href: "/analytics",
        labelKey: "nav.analytics",
        icon: BarChart3Icon,
        requiredPermissions: ["analytics:read"],
      },
      {
        href: "/documents",
        labelKey: "nav.documents",
        icon: FileTextIcon,
        requiredPermissions: ["documents:read"],
      },
      {
        href: "/support",
        labelKey: "nav.support",
        icon: LifeBuoyIcon,
      },
    ],
  },
  {
    id: "sales",
    labelKey: "nav.group.sales",
    items: [
      {
        href: "/leads",
        labelKey: "nav.leads",
        icon: UsersRoundIcon,
        requiredPermissions: ["leads:read"],
      },
      {
        href: "/contacts",
        labelKey: "nav.contacts",
        icon: ContactIcon,
        requiredPermissions: ["contacts:read"],
      },
      {
        href: "/accounts",
        labelKey: "nav.accounts",
        icon: Building2Icon,
        requiredPermissions: ["accounts:read"],
      },
      {
        href: "/deals",
        labelKey: "nav.deals",
        icon: BriefcaseBusinessIcon,
        requiredPermissions: ["deals:read"],
      },
    ],
  },
  {
    id: "engagement",
    labelKey: "nav.group.engagement",
    items: [
      {
        href: "/tasks",
        labelKey: "nav.tasks",
        icon: ListTodoIcon,
        requiredPermissions: ["activities:read"],
      },
      {
        href: "/meetings",
        labelKey: "nav.meetings",
        icon: CalendarDaysIcon,
        requiredPermissions: ["activities:read"],
      },
      {
        href: "/calls",
        labelKey: "nav.calls",
        icon: PhoneCallIcon,
        requiredPermissions: ["activities:read"],
      },
      {
        href: "/campaigns",
        labelKey: "nav.campaigns",
        icon: MegaphoneIcon,
        requiredPermissions: ["campaigns:read"],
        feature: "campaigns",
      },
    ],
  },
  {
    id: "admin",
    labelKey: "nav.group.admin",
    items: [
      {
        href: "/organization",
        labelKey: "nav.organization",
        icon: ShieldCheckIcon,
        requiredPermissions: [
          "organization:read",
          "organization:update",
          "members:read",
          "invitations:read",
          "roles:read",
          "audit:read",
          "billing:read",
        ],
      },
      {
        href: "/platform-admin",
        labelKey: "nav.platformAdmin",
        icon: WrenchIcon,
        platformAdminOnly: true,
      },
    ],
  },
];

const ALL_NAV_ITEMS: readonly NavItemDef[] = SIDEBAR_NAV_GROUPS.flatMap(
  (group) => group.items,
);

export function ActiveRouteTitle() {
  const pathname = usePathname();
  const { t } = useI18n();
  if (pathname === "/account" || pathname.startsWith("/account/")) {
    return <span>{t("header.myAccount")}</span>;
  }
  const matched = ALL_NAV_ITEMS.find((item) =>
    item.href === "/"
      ? pathname === "/"
      : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return <span>{matched ? t(matched.labelKey) : "Velora CRM"}</span>;
}

interface SidebarNavListProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarNavList({
  collapsed = false,
  onNavigate,
}: SidebarNavListProps) {
  const pathname = usePathname();
  const { t, tr } = useI18n();
  const { tenantSlug, hasFeature, hasAnyPermission, sessionUser } = useTenant();
  const canAccessPlatformAdmin = Boolean(
    sessionUser?.isPlatformAdmin || sessionUser?.isBillingReviewer,
  );

  const isItemVisible = useCallback(
    (item: NavItemDef) => {
      if (item.platformAdminOnly && !canAccessPlatformAdmin) return false;
      if (item.feature && !hasFeature(item.feature)) return false;
      if (item.requiredPermissions && !hasAnyPermission(item.requiredPermissions)) {
        return false;
      }
      return true;
    },
    [canAccessPlatformAdmin, hasAnyPermission, hasFeature],
  );

  const warmRoute = useCallback(
    (item: NavItemDef) => {
      if (!isItemVisible(item)) return;
      const paths = ROUTE_PREFETCH_PATHS[item.href];
      if (!paths) return;
      for (const path of paths) {
        prefetchApi(path, tenantSlug);
      }
    },
    [isItemVisible, tenantSlug],
  );

  return (
    <nav
      aria-label={tr("CRM Modules", "Các phân hệ CRM")}
      className="flex flex-1 flex-col gap-5 overflow-y-auto px-2.5 py-3"
    >
      {SIDEBAR_NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(isItemVisible);
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.id} className="space-y-1">
            {!collapsed ? (
              <p className="px-2.5 pb-1 text-xs font-medium text-[var(--text-muted)]">
                {t(group.labelKey)}
              </p>
            ) : (
              <div
                aria-hidden="true"
                className="mx-auto my-1 h-px w-6 bg-[var(--border-subtle)]"
              />
            )}

            <ul className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const label = t(item.labelKey);
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                if (collapsed) {
                  return (
                    <li key={item.href}>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Link
                              href={item.href}
                              aria-label={label}
                              aria-current={isActive ? "page" : undefined}
                              onPointerEnter={() => warmRoute(item)}
                              onFocus={() => warmRoute(item)}
                              onClick={onNavigate}
                              className="crm-nav-item justify-center px-0 py-2.5"
                            />
                          }
                        >
                          <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        </TooltipTrigger>
                        <TooltipContent
                          side="right"
                          sideOffset={10}
                          className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                        >
                          {label}
                        </TooltipContent>
                      </Tooltip>
                    </li>
                  );
                }

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      onPointerEnter={() => warmRoute(item)}
                      onFocus={() => warmRoute(item)}
                      onClick={onNavigate}
                      className="crm-nav-item"
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
