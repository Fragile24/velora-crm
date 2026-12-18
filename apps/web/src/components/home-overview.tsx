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
  getActivityPriorityLabel,
  getLocalizedActivityModuleConfig,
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
  permission?: string;
  feature?: "campaigns";
}[] = [
  { slug: "org-overview", labelKey: "home.dashboard.orgOverview" },
  {
    slug: "lead-analytics",
    labelKey: "home.dashboard.leadAnalytics",
    permission: "leads:read",
  },
  {
    slug: "deal-insights",
    labelKey: "home.dashboard.dealInsights",
    permission: "deals:read",
  },
  {
    slug: "activity-stats",
    labelKey: "home.dashboard.activityStats",
    permission: "activities:read",
  },
  {
    slug: "marketing-metrics",
    labelKey: "home.dashboard.marketingMetrics",
    permission: "campaigns:read",
    feature: "campaigns",
  },
];

const MODULES: readonly {
  href: string;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: typeof UsersRoundIcon;
  permission: string;
  feature?: "campaigns";
}[] = [
  {
    href: "/analytics",
    labelKey: "nav.analytics",
    descriptionKey: "home.moduleDesc.analytics",
    icon: BarChart3Icon,
    permission: "analytics:read",
  },
  {
    href: "/leads",
    labelKey: "nav.leads",
    descriptionKey: "home.moduleDesc.leads",
    icon: UsersRoundIcon,
    permission: "leads:read",
  },
  {
    href: "/contacts",
    labelKey: "nav.contacts",
    descriptionKey: "home.moduleDesc.contacts",
    icon: ContactIcon,
    permission: "contacts:read",
  },
  {
    href: "/accounts",
    labelKey: "nav.accounts",
    descriptionKey: "home.moduleDesc.accounts",
    icon: Building2Icon,
    permission: "accounts:read",
  },
  {
    href: "/deals",
    labelKey: "nav.deals",
    descriptionKey: "home.moduleDesc.deals",
    icon: BriefcaseBusinessIcon,
    permission: "deals:read",
  },
  {
    href: "/tasks",
    labelKey: "nav.tasks",
    descriptionKey: "home.moduleDesc.tasks",
    icon: ListTodoIcon,
    permission: "activities:read",
  },
  {
    href: "/meetings",
    labelKey: "nav.meetings",
    descriptionKey: "home.moduleDesc.meetings",
    icon: CalendarDaysIcon,
    permission: "activities:read",
  },
  {
    href: "/calls",
    labelKey: "nav.calls",
    descriptionKey: "home.moduleDesc.calls",
    icon: PhoneCallIcon,
    permission: "activities:read",
  },
  {
    href: "/campaigns",
    labelKey: "nav.campaigns",
    descriptionKey: "home.moduleDesc.campaigns",
    icon: MegaphoneIcon,
    permission: "campaigns:read",
    feature: "campaigns",
  },
];

const ORG_SHORTCUTS: readonly {
  href: string;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: typeof UsersIcon;
  permission: string;
}[] = [
  {
    href: "/organization?tab=invitations",
    labelKey: "org.tabs.invitations",
    descriptionKey: "home.orgDesc.invitations",
    icon: MailPlusIcon,
    permission: "invitations:read",
  },
  {
    href: "/organization?tab=roles",
    labelKey: "org.tabs.roles",
    descriptionKey: "home.orgDesc.roles",
    icon: ShieldCheckIcon,
    permission: "roles:read",
  },
  {
    href: "/organization?tab=localization",
    labelKey: "org.tabs.localization",
    descriptionKey: "home.orgDesc.localization",
    icon: GlobeIcon,
    permission: "organization:read",
  },
  {
    href: "/organization?tab=audit",
    labelKey: "org.tabs.audit",
    descriptionKey: "home.orgDesc.audit",
    icon: HistoryIcon,
    permission: "audit:read",
  },
];

export function HomeOverview() {
  const { t, tr, locale, currency } = useI18n();
  const isVi = locale === "vi";
  const { tenantSlug, currentActor, can, hasAnyPermission, hasFeature } =
    useTenant();
  const canReadAnalytics = can("analytics:read");
  const canReadDeals = can("deals:read");
  const canReadLeads = can("leads:read");
  const canReadActivities = can("activities:read");
  const canCreateLead = can("leads:create");
  const visibleModules = MODULES.filter(
    (item) =>
      can(item.permission) && (!item.feature || hasFeature(item.feature)),
  );
  const visibleAnalyticsShortcuts = ANALYTICS_SHORTCUTS.filter(
    (item) =>
      (!item.permission || can(item.permission)) &&
      (!item.feature || hasFeature(item.feature)),
  );
  const visibleOrgShortcuts = ORG_SHORTCUTS.filter((item) =>
    can(item.permission),
  );
  const canOpenOrg = hasAnyPermission([
    "organization:read",
    "organization:update",
    "members:read",
    "invitations:read",
    "roles:read",
    "audit:read",
    "billing:read",
  ]);
  const [rawHomeData, setHomeData] = useState<HomeAnalyticsData | null>(() =>
    canReadAnalytics
      ? (peekApiCache<HomeAnalyticsData>("/api/analytics/home", tenantSlug) ??
        null)
      : null,
  );
  const [rawLoading, setLoading] = useState(
    () => canReadAnalytics && !rawHomeData,
  );
  const [rawLoadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const homeData = canReadAnalytics ? rawHomeData : null;
  const displayCurrency = homeData?.currency ?? currency;
  const loading = canReadAnalytics && rawLoading;
  const loadError = canReadAnalytics ? rawLoadError : null;

  useEffect(() => {
    if (!canReadAnalytics) {
      return;
    }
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
  }, [tenantSlug, currentActor?.userId, refreshTick, canReadAnalytics]);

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
          {canReadAnalytics ? (
            <Link
              href="/analytics"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              <BarChart3Icon className="h-4 w-4" aria-hidden="true" />
              <span>{t("home.openAnalytics")}</span>
            </Link>
          ) : null}
          {canCreateLead ? (
            <Link
              href="/leads/new"
              className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t("home.createLead")}
            </Link>
          ) : null}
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
      {canReadAnalytics && (canReadDeals || canReadLeads || canReadActivities) ? (
      <section
        aria-label={tr(
          "Workspace key metrics",
          "Chỉ số chính của không gian làm việc",
        )}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {canReadDeals ? (
          <>
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">
                {t("home.kpi.pipeline")}
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
                {homeData
                  ? formatMetricValue(homeData.kpis.openPipelineValue, "currency", true, displayCurrency, locale)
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
                  ? formatMetricValue(homeData.kpis.closedWonValue, "currency", true, displayCurrency, locale)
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
          </>
        ) : null}

        {canReadLeads ? (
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
        ) : null}

        {canReadActivities ? (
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
        ) : null}
      </section>
      ) : null}

      {/* Home analytics preview cards */}
      {homeData && (canReadDeals || canReadActivities) ? (
        <section
          aria-label={tr(
            "Home analytics widgets",
            "Tiện ích phân tích trang chủ",
          )}
          className="grid gap-5 xl:grid-cols-12"
        >
          {canReadDeals ? (
            <>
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
                            {getStageLabel(stage.stage as DealStage, locale)}{" "}
                            <span className="text-slate-500">({stage.count})</span>
                          </span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatMetricValue(stage.value, "currency", true, displayCurrency, locale)}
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
                          {getStageLabel(deal.stage as DealStage, locale)}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">
                        {formatMetricValue(deal.value, "currency", true, displayCurrency, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            </>
          ) : null}

          {canReadActivities ? (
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
                        {getLocalizedActivityModuleConfig(
                          act.type as ActivityModuleType,
                          locale,
                        )?.singular ?? act.type}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {act.ownerName ?? t("home.unassigned")} ·{" "}
                      {getActivityPriorityLabel(
                        act.priority as ActivityPriority,
                        locale,
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            </article>
          ) : null}
        </section>
      ) : null}

      {/* Quick Analytics Dashboard Jump Bar */}
      {canReadAnalytics && visibleAnalyticsShortcuts.length > 0 ? (
        <section
          aria-label={tr(
            "Analytics dashboards shortcuts",
            "Lối tắt bảng điều khiển phân tích",
          )}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BarChart3Icon className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>{t("home.analyticsDashboards")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {visibleAnalyticsShortcuts.map((dash) => (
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
      ) : null}

      {visibleModules.length > 0 ? (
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
          {visibleModules.map((item) => {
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
      ) : null}

      {canOpenOrg ? (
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
          {visibleOrgShortcuts.map((item) => {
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
      ) : null}
    </div>
  );
}
