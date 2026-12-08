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
  ListTodoIcon,
  MegaphoneIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";

export interface NavItemDef {
  href: string;
  labelKey: TranslationKey;
  icon: typeof LayoutDashboardIcon;
}

export interface NavGroupDef {
  id: string;
  label: string;
  items: readonly NavItemDef[];
}

export const SIDEBAR_NAV_GROUPS: readonly NavGroupDef[] = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      { href: "/", labelKey: "nav.overview", icon: LayoutDashboardIcon },
      { href: "/analytics", labelKey: "nav.analytics", icon: BarChart3Icon },
      { href: "/documents", labelKey: "nav.documents", icon: FileTextIcon },
    ],
  },
  {
    id: "sales",
    label: "Sales",
    items: [
      { href: "/leads", labelKey: "nav.leads", icon: UsersRoundIcon },
      { href: "/contacts", labelKey: "nav.contacts", icon: ContactIcon },
      { href: "/accounts", labelKey: "nav.accounts", icon: Building2Icon },
      { href: "/deals", labelKey: "nav.deals", icon: BriefcaseBusinessIcon },
    ],
  },
  {
    id: "engagement",
    label: "Activities & Marketing",
    items: [
      { href: "/tasks", labelKey: "nav.tasks", icon: ListTodoIcon },
      { href: "/meetings", labelKey: "nav.meetings", icon: CalendarDaysIcon },
      { href: "/calls", labelKey: "nav.calls", icon: PhoneCallIcon },
      { href: "/campaigns", labelKey: "nav.campaigns", icon: MegaphoneIcon },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    items: [
      {
        href: "/organization",
        labelKey: "nav.organization",
        icon: ShieldCheckIcon,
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
  if (pathname.startsWith("/account")) {
    return <span>{t("header.myAccount")}</span>;
  }
  const matched = ALL_NAV_ITEMS.find((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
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
  const { t } = useI18n();

  return (
    <nav
      aria-label="CRM Modules"
      className="flex flex-1 flex-col gap-5 overflow-y-auto px-2.5 py-3"
    >
      {SIDEBAR_NAV_GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          {!collapsed ? (
            <p className="px-2.5 pb-1 text-xs font-medium text-[var(--text-muted)]">
              {group.label}
            </p>
          ) : (
            <div
              aria-hidden="true"
              className="mx-auto my-1 h-px w-6 bg-[var(--border-subtle)]"
            />
          )}

          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const label = t(item.labelKey);
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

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
      ))}
    </nav>
  );
}
