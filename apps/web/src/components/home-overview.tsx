"use client";

import {
  ArrowRightIcon,
  BarChart3Icon,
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
import { useEffect, useState } from "react";
import { ApiStatus } from "@/components/api-status";
import { fetchHomeAnalytics } from "@/features/analytics/analytics.api";
import { CHART_COLORS, formatMetricValue } from "@/features/analytics/analytics.format";
import type { HomeAnalyticsData } from "@/features/analytics/analytics.types";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";
import { useTenant } from "@/lib/tenant-context";

const ANALYTICS_SHORTCUTS = [
  { slug: "org-overview", label: "Org Overview" },
  { slug: "lead-analytics", label: "Lead Analytics" },
  { slug: "deal-insights", label: "Deal Insights" },
  { slug: "activity-stats", label: "Activity Stats" },
  { slug: "marketing-metrics", label: "Marketing Metrics" },
] as const;

const MODULES: readonly {
  href: string;
  labelKey: TranslationKey;
  description: string;
  icon: typeof UsersRoundIcon;
}[] = [
  {
    href: "/analytics",
    labelKey: "nav.analytics",
    description: "Dashboards, KPIs, target meters, funnels, cohorts, and quadrants.",
    icon: BarChart3Icon,
  },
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
  const { tenantSlug, currentActor } = useTenant();
  const [homeData, setHomeData] = useState<HomeAnalyticsData | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchHomeAnalytics(tenantSlug, controller.signal)
      .then((data) => setHomeData(data))
      .catch(() => {
        if (!controller.signal.aborted) setHomeData(null);
      });
    return () => controller.abort();
  }, [tenantSlug, currentActor?.userId]);

  const maxStageVal = Math.max(
    1,
    ...(homeData?.pipelineByStage.map((s) => s.value) ?? [1]),
  );

  return (
    <div className="flex w-full flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {currentActor
              ? `Welcome, ${currentActor.name}`
              : t("home.title")}
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">{t("home.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/analytics"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <BarChart3Icon className="h-4 w-4" aria-hidden="true" />
            <span>Open Analytics</span>
          </Link>
          <Link
            href="/leads/new"
            className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t("home.createLead")}
          </Link>
        </div>
      </header>

      {/* Zoho-style Home KPI Strip */}
      <section
        aria-label="Workspace key metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">My Open Pipeline</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {homeData
              ? formatMetricValue(homeData.kpis.openPipelineValue, "currency", true)
              : "—"}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {homeData ? `${homeData.kpis.openDealsCount} active deals` : "Loading…"}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Closed Won Revenue</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {homeData
              ? formatMetricValue(homeData.kpis.closedWonValue, "currency", true)
              : "—"}
          </p>
          <p className="mt-1.5 text-xs text-emerald-700 tabular-nums">
            {homeData ? `${homeData.kpis.winRatePercent}% win rate` : "Loading…"}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Leads</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {homeData ? homeData.kpis.totalLeads.toLocaleString() : "—"}
          </p>
          <p className="mt-1.5 text-xs text-amber-800 tabular-nums">
            {homeData ? `${homeData.kpis.hotLeadsCount} hot leads` : "Loading…"}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Open Tasks & Meetings
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {homeData
              ? (
                  homeData.kpis.openTasksCount +
                  homeData.kpis.upcomingMeetingsCount
                ).toLocaleString()
              : "—"}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {homeData
              ? `${homeData.kpis.openTasksCount} tasks · ${homeData.kpis.upcomingMeetingsCount} meetings`
              : "Loading…"}
          </p>
        </article>
      </section>

      {/* Live Home Analytics Preview Cards */}
      {homeData ? (
        <section
          aria-label="Home analytics widgets"
          className="grid gap-5 xl:grid-cols-12"
        >
          <article className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Pipeline by Stage
                </h2>
                <p className="text-xs text-slate-500">
                  Live deal value across sales stages
                </p>
              </div>
              <Link
                href="/analytics?dashboard=deal-insights"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Deal Insights →
              </Link>
            </div>
            <div className="space-y-3">
              {homeData.pipelineByStage.map((stage, idx) => {
                const pct = Math.max(
                  stage.value > 0 ? 6 : 0,
                  Math.round((stage.value / maxStageVal) * 100),
                );
                return (
                  <div key={stage.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {stage.label}{" "}
                        <span className="text-slate-500">({stage.count})</span>
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatMetricValue(stage.value, "currency", true)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            CHART_COLORS[idx % CHART_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-4">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Top Open Deals
                </h2>
                <p className="text-xs text-slate-500">
                  Highest-value active opportunities
                </p>
              </div>
              <Link
                href="/deals"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                All Deals →
              </Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {homeData.topDeals.map((deal) => (
                <li
                  key={deal.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/deals/${deal.id}`}
                      className="block truncate text-sm font-medium text-slate-900 hover:underline"
                    >
                      {deal.title}
                    </Link>
                    <p className="truncate text-xs text-slate-500">
                      {deal.accountName ?? "No account"} · {deal.stage}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatMetricValue(deal.value, "currency", true)}
                  </span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-3">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  My Open Activities
                </h2>
                <p className="text-xs text-slate-500">
                  Upcoming tasks, meetings & calls
                </p>
              </div>
              <Link
                href="/analytics?dashboard=activity-stats"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Stats →
              </Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {homeData.upcomingActivities.map((act) => (
                <li key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-slate-900">
                      {act.subject}
                    </span>
                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {act.type}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {act.ownerName ?? "Unassigned"} · {act.priority}
                  </p>
                </li>
              ))}
            </ul>
          </article>
        </section>
      ) : null}

      {/* Quick Analytics Dashboard Jump Bar */}
      <section
        aria-label="Analytics dashboards shortcuts"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <BarChart3Icon className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <span>Analytics Dashboards</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ANALYTICS_SHORTCUTS.map((dash) => (
            <Link
              key={dash.slug}
              href={`/analytics?dashboard=${dash.slug}`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            >
              {dash.label}
            </Link>
          ))}
        </div>
      </section>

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

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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
