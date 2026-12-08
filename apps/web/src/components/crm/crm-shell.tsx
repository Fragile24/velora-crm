"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import {
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  ContactIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MegaphoneIcon,
  PhoneCallIcon,
  PlusIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { CreateOrganizationDialog } from "@/features/organization/components/create-organization-dialog";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";
import { useTenant } from "@/lib/tenant-context";

const NAV_ITEMS: readonly {
  href: string;
  labelKey: TranslationKey;
  icon: typeof LayoutDashboardIcon;
}[] = [
  { href: "/", labelKey: "nav.overview", icon: LayoutDashboardIcon },
  { href: "/leads", labelKey: "nav.leads", icon: UsersRoundIcon },
  { href: "/contacts", labelKey: "nav.contacts", icon: ContactIcon },
  { href: "/accounts", labelKey: "nav.accounts", icon: Building2Icon },
  { href: "/deals", labelKey: "nav.deals", icon: BriefcaseBusinessIcon },
  { href: "/tasks", labelKey: "nav.tasks", icon: ListTodoIcon },
  { href: "/meetings", labelKey: "nav.meetings", icon: CalendarDaysIcon },
  { href: "/calls", labelKey: "nav.calls", icon: PhoneCallIcon },
  { href: "/campaigns", labelKey: "nav.campaigns", icon: MegaphoneIcon },
  { href: "/organization", labelKey: "nav.organization", icon: ShieldCheckIcon },
];

function CrmNavLinks() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav
      aria-label="CRM Modules"
      className="hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto md:flex"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-50 px-2.5 py-1.5 text-sm font-semibold text-blue-700"
                : "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}

export function CrmShell({ children }: { children: ReactNode }) {
  const {
    tenantSlug,
    tenants,
    members,
    activeUserId,
    setTenantSlug,
    setActiveUserId,
  } = useTenant();
  const { t } = useI18n();
  const [createOrgOpen, setCreateOrgOpen] = useState(false);

  const workspaceItems = tenants.map((item) => ({
    value: item.slug,
    label: item.name,
  }));

  const activeMemberItems = members
    .filter((m) => !m.status || m.status === "ACTIVE")
    .map((m) => ({
      value: m.userId,
      label: `${m.name} (${m.roleName ?? m.role})`,
    }));

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Link
            href="/leads"
            className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight text-slate-900"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-700 text-white">
              <SparklesIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Velora CRM</span>
          </Link>

          <Suspense fallback={<div className="hidden h-8 w-64 md:block" />}>
            <CrmNavLinks />
          </Suspense>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {activeMemberItems.length > 0 && activeUserId ? (
            <Select
              items={activeMemberItems}
              value={activeUserId}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setActiveUserId(next);
              }}
            >
              <SelectTrigger
                aria-label={t("header.actingAs")}
                className="hidden h-8 max-w-48 items-center justify-between gap-2 rounded-md border border-slate-300 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 lg:inline-flex"
              >
                <span className="truncate">
                  <SelectValue />
                </span>
                <ChevronDownIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="min-w-56 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {activeMemberItems.map((member) => (
                  <SelectItem
                    key={member.value}
                    value={member.value}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {member.label}
                    <SelectItemIndicator>
                      <CheckIcon className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}

          {workspaceItems.length > 0 ? (
            <Select
              items={workspaceItems}
              value={tenantSlug}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setTenantSlug(next);
              }}
            >
              <SelectTrigger
                aria-label="Active workspace"
                className="inline-flex h-8 min-w-32 items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <SelectValue />
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="min-w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {workspaceItems.map((ws) => (
                  <SelectItem
                    key={ws.value}
                    value={ws.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {ws.label}
                    <SelectItemIndicator>
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <span className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              {t("header.workspace")}: {tenantSlug}
            </span>
          )}

          <button
            type="button"
            onClick={() => setCreateOrgOpen(true)}
            aria-label={t("header.newOrg")}
            title={t("header.newOrg")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col">{children}</main>

      <CreateOrganizationDialog
        open={createOrgOpen}
        onOpenChange={setCreateOrgOpen}
      />
    </div>
  );
}
