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
  CheckIcon,
  ChevronDownIcon,
  ContactIcon,
  LayoutDashboardIcon,
  SparklesIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { useTenant } from "@/lib/tenant-context";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboardIcon, ready: true },
  { href: "/leads", label: "Leads", icon: UsersRoundIcon, ready: true },
  { href: "/contacts", label: "Contacts", icon: ContactIcon, ready: false },
  { href: "/companies", label: "Companies", icon: Building2Icon, ready: false },
  { href: "/deals", label: "Deals", icon: BriefcaseBusinessIcon, ready: false },
] as const;

function CrmNavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="CRM Modules" className="hidden items-center gap-1 md:flex">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

        if (!item.ready) {
          return (
            <span
              key={item.href}
              title="Coming soon"
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-400"
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </span>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700"
                : "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function CrmShell({ children }: { children: ReactNode }) {
  const { tenantSlug, tenants, setTenantSlug } = useTenant();

  const workspaceItems = tenants.map((t) => ({ value: t.slug, label: t.name }));

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/leads"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900"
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

        <div className="flex items-center gap-3">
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
                className="inline-flex h-8 min-w-36 items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
              Workspace: {tenantSlug}
            </span>
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
