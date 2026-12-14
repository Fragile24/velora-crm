"use client";

import {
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
  RefreshCwIcon,
  ShieldCheckIcon,
  UsersIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchHomeAnalytics } from "@/features/analytics/analytics.api";
import {
  invalidateApiCache,
  peekApiCache,
  type ApiError,
} from "@/lib/api-client";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { CHART_COLORS, formatMetricValue } from "@/features/analytics/analytics.format";
import type { HomeAnalyticsData } from "@/features/analytics/analytics.types";
import {
  ACTIVITY_MODULE_CONFIG,
  getActivityPriorityLabel,
} from "@/features/activities/activities.constants";
import type { ActivityModuleType, ActivityPriority } from "@/features/activities/activities.types";
import { getStageLabel } from "@/features/deals/deals.constants";
import type { DealStage } from "@/features/deals/deals.types";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";
import { useTenant } from "@/lib/tenant-context";

const ANALYTICS_SHORTCUTS: readonly {
  slug: string;
  labelKey: TranslationKey;
}[] = [
  { slug: "org-overview", labelKey: "home.dashboard.orgOverview" },
  { slug: "lead-analytics", labelKey: "home.dashboard.leadAnalytics" },
  { slug: "deal-insights", labelKey: "home.dashboard.dealInsights" },
  { slug: "activity-stats", labelKey: "home.dashboard.activityStats" },
  { slug: "marketing-metrics", labelKey: "home.dashboard.marketingMetrics" },
];

const MODULES: readonly {
  href: string;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: typeof UsersRoundIcon;
}[] = [
  {
    href: "/analytics",
    labelKey: "nav.analytics",
    descriptionKey: "home.moduleDesc.analytics",
    icon: BarChart3Icon,
  },
  {
    href: "/leads",
    labelKey: "nav.leads",
    descriptionKey: "home.moduleDesc.leads",
    icon: UsersRoundIcon,
  },
  {
    href: "/contacts",
    labelKey: "nav.contacts",
    descriptionKey: "home.moduleDesc.contacts",
    icon: ContactIcon,
  },
  {
    href: "/accounts",
    labelKey: "nav.accounts",
    descriptionKey: "home.moduleDesc.accounts",
    icon: Building2Icon,
  },
  {
    href: "/deals",
    labelKey: "nav.deals",
    descriptionKey: "home.moduleDesc.deals",
    icon: BriefcaseBusinessIcon,
  },
  {
    href: "/tasks",
    labelKey: "nav.tasks",
    descriptionKey: "home.moduleDesc.tasks",
    icon: ListTodoIcon,
  },
  {
    href: "/meetings",
    labelKey: "nav.meetings",
    descriptionKey: "home.moduleDesc.meetings",
    icon: CalendarDaysIcon,
  },
  {
    href: "/calls",
    labelKey: "nav.calls",
    descriptionKey: "home.moduleDesc.calls",
    icon: PhoneCallIcon,
  },
  {
    href: "/campaigns",
    labelKey: "nav.campaigns",
    descriptionKey: "home.moduleDesc.campaigns",
    icon: MegaphoneIcon,
  },
];

const ORG_SHORTCUTS: readonly {
  href: string;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: typeof UsersIcon;
}[] = [
  {
    href: "/organization?tab=invitations",
    labelKey: "org.tabs.invitations",
    descriptionKey: "home.orgDesc.invitations",
    icon: MailPlusIcon,
  },
  {
    href: "/organization?tab=roles",
    labelKey: "org.tabs.roles",
    descriptionKey: "home.orgDesc.roles",
    icon: ShieldCheckIcon,
  },
  {
    href: "/organization?tab=localization",
    labelKey: "org.tabs.localization",
    descriptionKey: "home.orgDesc.localization",
    icon: GlobeIcon,
  },
  {
    href: "/organization?tab=audit",
    labelKey: "org.tabs.audit",
    descriptionKey: "home.orgDesc.audit",
    icon: HistoryIcon,
  },
];

export function HomeOverview() {
  const { t, locale } = useI18n();
  const isVi = locale === "vi";
  const { tenantSlug, currentActor } = useTenant();
  const [homeData, setHomeData] = useState<HomeAnalyticsData | null>(
    () => peekApiCache<HomeAnalyticsData>("/api/analytics/home", tenantSlug) ?? null,
  );
  const [loading, setLoading] = useState(() => !homeData);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchHomeAnalytics(tenantSlug, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setHomeData(data);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const status = (error as Partial<ApiError>)?.status;
        if (status === 403) {
          setHomeData(null);
          setLoadError(null);
          return;
        }
        setLoadError(
          getErrorMessage(
            error,
            "Could not load workspace metrics.",
            "Không thể tải số liệu không gian làm việc.",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [tenantSlug, currentActor?.userId, refreshTick]);

  const handleRetryMetrics = () => {
    invalidateApiCache(["/api/analytics/home"]);
    setLoading(true);
    setLoadError(null);
    setRefreshTick((n) => n + 1);
  };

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
              ? t("home.welcome", { name: currentActor.name })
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
            <span>{t("home.openAnalytics")}</span>
          </Link>
          <Link
            href="/leads/new"
            className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t("home.createLead")}
          </Link>
        </div>
      </header>

      {loadError && !homeData ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={handleRetryMetrics}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-300 bg-white px-2.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <RefreshCwIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isVi ? "Thử lại" : "Try again"}</span>
          </button>
        </div>
      ) : null}

      {/* Workspace key metrics */}
      <section
        aria-label="Workspace key metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {t("home.kpi.pipeline")}
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {homeData
              ? formatMetricValue(homeData.kpis.openPipelineValue, "currency", true)
              : "—"}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {homeData
              ? t("home.kpi.activeDeals", {
                  count: homeData.kpis.openDealsCount,
                })
              : loading
                ? t("home.loading")
                : "—"}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {t("home.kpi.closedWon")}
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {homeData
              ? formatMetricValue(homeData.kpis.closedWonValue, "currency", true)
              : "—"}
          </p>
          <p className="mt-1.5 text-xs text-emerald-700 tabular-nums">
            {homeData
              ? t("home.kpi.winRate", {
                  count: homeData.kpis.winRatePercent,
                })
              : loading
                ? t("home.loading")
                : "—"}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {t("home.kpi.totalLeads")}
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {homeData ? homeData.kpis.totalLeads.toLocaleString() : "—"}
          </p>
          <p className="mt-1.5 text-xs text-amber-800 tabular-nums">
            {homeData
              ? t("home.kpi.hotLeads", {
                  count: homeData.kpis.hotLeadsCount,
                })
              : loading
                ? t("home.loading")
                : "—"}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            {t("home.kpi.openTasks")}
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
              ? t("home.kpi.tasksMeetings", {
                  tasks: homeData.kpis.openTasksCount,
                  meetings: homeData.kpis.upcomingMeetingsCount,
                })
              : loading
                ? t("home.loading")
                : "—"}
          </p>
        </article>
      </section>

      {/* Home analytics preview cards */}
      {homeData ? (
        <section
          aria-label="Home analytics widgets"
          className="grid gap-5 xl:grid-cols-12"
        >
          <article className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {t("home.pipelineByStage")}
                </h2>
                <p className="text-xs text-slate-500">
                  {t("home.pipelineByStageSubtitle")}
                </p>
              </div>
              <Link
                href="/analytics?dashboard=deal-insights"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                {t("home.dealInsights")}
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
                  {t("home.topOpenDeals")}
                </h2>
                <p className="text-xs text-slate-500">
                  {t("home.topOpenDealsSubtitle")}
                </p>
              </div>
              <Link
                href="/deals"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                {t("home.allDeals")}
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
                      {deal.accountName ?? t("home.noAccount")} ·{" "}
                      {getStageLabel(deal.stage as DealStage)}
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
                  {t("home.myOpenActivities")}
                </h2>
                <p className="text-xs text-slate-500">
                  {t("home.myOpenActivitiesSubtitle")}
                </p>
              </div>
              <Link
                href="/analytics?dashboard=activity-stats"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                {t("home.stats")}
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
                      {ACTIVITY_MODULE_CONFIG[act.type as ActivityModuleType]
                        ?.singular ?? act.type}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {act.ownerName ?? t("home.unassigned")} ·{" "}
                    {getActivityPriorityLabel(
                      act.priority as ActivityPriority,
                    )}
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
          <span>{t("home.analyticsDashboards")}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ANALYTICS_SHORTCUTS.map((dash) => (
            <Link
              key={dash.slug}
              href={`/analytics?dashboard=${dash.slug}`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            >
              {t(dash.labelKey)}
            </Link>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="crm-modules-heading"
        className="crm-deferred-section rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="mb-4">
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

        <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href} className="border-b border-slate-100">
                <Link
                  href={item.href}
                  className="group flex items-start gap-3 rounded-sm py-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 group-hover:text-blue-700"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900 group-hover:text-blue-700">
                      {t(item.labelKey)}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                      {t(item.descriptionKey)}
                    </span>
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

        <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          {ORG_SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href} className="border-b border-slate-100">
                <Link
                  href={item.href}
                  className="group flex items-start gap-3 rounded-sm py-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 group-hover:text-blue-700"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900 group-hover:text-blue-700">
                      {t(item.labelKey)}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                      {t(item.descriptionKey)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
