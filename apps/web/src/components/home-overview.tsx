"use client";

import {
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarDaysIcon,
  ContactIcon,
  GlobeIcon,
  HistoryIcon,
  ListTodoIcon,
  MailPlusIcon,
  MegaphoneIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
  UsersIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";

const MODULES: readonly {
  href: string;
  labelKey: TranslationKey;
  description: string;
  icon: typeof UsersRoundIcon;
}[] = [
  {
    href: "/leads",
    labelKey: "nav.leads",
    description: "Capture, qualify, and convert prospective customers.",
    icon: UsersRoundIcon,
  },
  {
    href: "/contacts",
    labelKey: "nav.contacts",
    description: "People, communication preferences, and account links.",
    icon: ContactIcon,
  },
  {
    href: "/accounts",
    labelKey: "nav.accounts",
    description: "Customer and partner organizations with full profiles.",
    icon: Building2Icon,
  },
  {
    href: "/deals",
    labelKey: "nav.deals",
    description: "Pipeline stages, values, close dates, and forecasting.",
    icon: BriefcaseBusinessIcon,
  },
  {
    href: "/tasks",
    labelKey: "nav.tasks",
    description: "Follow-ups and to-dos tied to accounts, contacts, and deals.",
    icon: ListTodoIcon,
  },
  {
    href: "/meetings",
    labelKey: "nav.meetings",
    description: "Customer meetings with schedule and location details.",
    icon: CalendarDaysIcon,
  },
  {
    href: "/calls",
    labelKey: "nav.calls",
    description: "Inbound and outbound call logs with outcomes.",
    icon: PhoneCallIcon,
  },
  {
    href: "/campaigns",
    labelKey: "nav.campaigns",
    description: "Marketing programs, budgets, and expected revenue.",
    icon: MegaphoneIcon,
  },
];

const ORG_SHORTCUTS: readonly {
  href: string;
  labelKey: TranslationKey;
  description: string;
  icon: typeof UsersIcon;
}[] = [
  {
    href: "/organization?tab=invitations",
    labelKey: "org.tabs.invitations",
    description: "Send single or bulk invites with expiring join links.",
    icon: MailPlusIcon,
  },
  {
    href: "/organization?tab=roles",
    labelKey: "org.tabs.roles",
    description: "Configure custom roles and module permission matrices.",
    icon: ShieldCheckIcon,
  },
  {
    href: "/organization?tab=localization",
    labelKey: "org.tabs.localization",
    description: "Set organization & personal language, timezone, and currency.",
    icon: GlobeIcon,
  },
  {
    href: "/organization?tab=audit",
    labelKey: "org.tabs.audit",
    description: "Review security events, role changes, and team activity.",
    icon: HistoryIcon,
  },
];

export function HomeOverview() {
  const { t } = useI18n();

  return (
    <div className="flex w-full flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          {t("home.title")}
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">{t("home.subtitle")}</p>
      </header>

      <section
        aria-labelledby="crm-modules-heading"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="crm-modules-heading"
              className="text-base font-semibold text-slate-900"
            >
              {t("home.modulesHeading")}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {t("home.modulesSubheading")}
            </p>
          </div>
          <Link
            href="/leads/new"
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            {t("home.createLead")}
          </Link>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="crm-card-link group flex h-full flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4 hover:border-blue-300 hover:bg-blue-50/50"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-100">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                    {t(item.labelKey)}
                    <ArrowRightIcon
                      className="h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-blue-700"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        aria-labelledby="org-governance-heading"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="org-governance-heading"
              className="text-base font-semibold text-slate-900"
            >
              {t("home.orgHeading")}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {t("home.orgSubheading")}
            </p>
          </div>
          <Link
            href="/organization"
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            {t("home.openOrg")}
          </Link>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ORG_SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="crm-card-link group flex h-full flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-4 hover:border-blue-300 hover:bg-blue-50/50"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-700 shadow-xs">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                    {t(item.labelKey)}
                    <ArrowRightIcon
                      className="h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-blue-700"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <ApiStatus />
    </div>
  );
}
