"use client";

import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  ClockIcon,
  HistoryIcon,
  RefreshCwIcon,
  SearchIcon,
  SearchXIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { invalidateApiCache, peekApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";
import { useTenant } from "@/lib/tenant-context";
import { buildRecordHistoryPath, listRecordHistory } from "../history.api";
import type {
  HistoryAction,
  HistoryEntityType,
  HistoryEntry,
  HistoryListResponse,
} from "../history.types";
import { TimelineEntry } from "./timeline-entry";

const ENTITY_LABEL_KEYS: Record<HistoryEntityType, TranslationKey> = {
  LEAD: "timeline.entity.lead",
  ACCOUNT: "timeline.entity.account",
  CONTACT: "timeline.entity.contact",
  DEAL: "timeline.entity.deal",
  CAMPAIGN: "timeline.entity.campaign",
  ACTIVITY: "timeline.entity.record",
};

const ACTION_FILTER_KEYS: {
  value: "ALL" | HistoryAction;
  labelKey: TranslationKey;
}[] = [
  { value: "ALL", labelKey: "timeline.filter.all" },
  { value: "UPDATED", labelKey: "timeline.filter.edits" },
  { value: "CREATED", labelKey: "timeline.filter.created" },
  { value: "DELETED", labelKey: "timeline.filter.deleted" },
];

interface TimelineGroup {
  key: string;
  label: string;
  items: HistoryEntry[];
}

export function RecordTimeline({
  entityType,
  entityId,
  entityLabel,
}: {
  entityType: HistoryEntityType;
  entityId: string;
  entityLabel?: string;
}) {
  const headingId = useId();
  const { tenantSlug, can } = useTenant();
  const { t, formatDate, formatDateTime } = useI18n();
  const canRead = can("history:read");
  const resolvedEntityLabel =
    entityLabel ?? t(ENTITY_LABEL_KEYS[entityType]);

  const initialCached = useMemo(
    () =>
      canRead
        ? peekApiCache<HistoryListResponse>(
            buildRecordHistoryPath(entityType, entityId),
            tenantSlug,
          )
        : undefined,
    [canRead, entityId, entityType, tenantSlug],
  );

  const [entries, setEntries] = useState<HistoryEntry[]>(
    () => initialCached?.items ?? [],
  );
  const [total, setTotal] = useState(() => initialCached?.total ?? 0);
  const [loading, setLoading] = useState(() => !initialCached);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [actionFilter, setActionFilter] = useState<"ALL" | HistoryAction>(
    "ALL",
  );
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!canRead) return;

    let active = true;
    const controller = new AbortController();

    listRecordHistory(entityType, entityId, tenantSlug, controller.signal)
      .then((response) => {
        if (!active) return;
        setEntries(response.items);
        setTotal(response.total);
        setError(null);
        setLoading(false);
        setRefreshing(false);
      })
      .catch((err) => {
        if (!active || controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : t("timeline.failed"),
        );
        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [canRead, entityId, entityType, refreshTick, t, tenantSlug]);

  const actionCounts = useMemo(() => {
    const counts: Record<"ALL" | HistoryAction, number> = {
      ALL: entries.length,
      UPDATED: 0,
      CREATED: 0,
      DELETED: 0,
    };
    for (const entry of entries) {
      counts[entry.action] += 1;
    }
    return counts;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return entries.filter((entry) => {
      if (actionFilter !== "ALL" && entry.action !== actionFilter) {
        return false;
      }
      if (!query) return true;

      const haystack = [
        entry.actor?.name,
        entry.actor?.email,
        ...entry.changes.flatMap((change) => [
          change.label,
          change.from,
          change.to,
        ]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [actionFilter, entries, search]);

  const groups = useMemo(
    () => groupEntriesByDay(filteredEntries, formatDate),
    [filteredEntries, formatDate],
  );

  const contributors = useMemo(() => {
    const people = new Set<string>();
    for (const entry of entries) {
      if (entry.actor?.id || entry.actor?.email) {
        people.add(entry.actor.id ?? entry.actor.email ?? "");
      }
    }
    return people.size;
  }, [entries]);

  const filtersActive = actionFilter !== "ALL" || search.trim() !== "";
  const lastChange = entries[0]?.createdAt;

  const handleRefresh = () => {
    invalidateApiCache(["/api/history"]);
    setRefreshing(true);
    setRefreshTick((tick) => tick + 1);
  };

  if (!canRead) {
    return null;
  }

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={loading}
      className="crm-surface-card overflow-hidden rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-5 sm:px-7">
        <div className="min-w-0 space-y-1.5">
          <h2
            id={headingId}
            className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
          >
            {t("timeline.title")}
          </h2>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <HistoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <strong className="font-medium text-[var(--text-secondary)]">
                {total}
              </strong>{" "}
              {total === 1 ? t("timeline.eventOne") : t("timeline.eventMany")}
            </span>

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <UsersIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <strong className="font-medium text-[var(--text-secondary)]">
                {contributors}
              </strong>{" "}
              {t("timeline.contributors")}
            </span>

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {lastChange
                  ? formatDateTime(lastChange)
                  : t("timeline.noChangesYet")}
              </span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          aria-label={t("timeline.refresh")}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-control)] bg-[var(--surface-control-on-card)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-control-hover)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
        >
          <RefreshCwIcon
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{t("timeline.refresh")}</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-inset)] px-6 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="overflow-x-auto">
          <SegmentedControl
            aria-label={t("timeline.filterAria")}
            value={actionFilter}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                setActionFilter(next as "ALL" | HistoryAction);
              }
            }}
            className="billing-segmented"
          >
            <SegmentedControlIndicator />
            {ACTION_FILTER_KEYS.map((item) => (
              <SegmentedControlItem key={item.value} value={item.value}>
                <span>{t(item.labelKey)}</span>
                {entries.length > 0 ? (
                  <span className="font-mono text-[11px] tabular-nums opacity-70">
                    {actionCounts[item.value]}
                  </span>
                ) : null}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        <div className="relative w-full sm:w-60">
          <SearchIcon
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-placeholder)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("timeline.search")}
            aria-label={t("timeline.searchAria")}
            className="h-8 w-full rounded-lg border border-[var(--border-control)] bg-[var(--surface-card)] pl-8 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus-visible:border-[var(--ui-ring-border)] focus-visible:outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={t("timeline.clearFilters")}
              className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            >
              <XIcon className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <TimelineLoading />
      ) : error ? (
        <div className="px-6 py-10 text-center sm:px-7">
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              handleRefresh();
            }}
            className="mt-3 text-sm font-medium text-[var(--accent-text)] hover:underline"
          >
            {t("timeline.tryAgain")}
          </button>
        </div>
      ) : entries.length === 0 ? (
        <TimelineEmpty entityLabel={resolvedEntityLabel} />
      ) : filtersActive && filteredEntries.length === 0 ? (
        <div className="px-6 py-12 text-center sm:px-7">
          <SearchXIcon
            className="mx-auto h-7 w-7 text-[var(--text-placeholder)]"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
            {t("timeline.noMatchTitle")}
          </p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {t("timeline.noMatchBody")}
          </p>
          <button
            type="button"
            onClick={() => {
              setActionFilter("ALL");
              setSearch("");
            }}
            className="mt-4 inline-flex h-8 items-center rounded-lg border border-[var(--border-control)] bg-[var(--surface-control-on-card)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)]"
          >
            {t("timeline.clearFilters")}
          </button>
        </div>
      ) : (
        <div className="px-6 py-6 sm:px-7">
          {filtersActive ? (
            <p
              role="status"
              className="mb-5 text-xs text-[var(--text-muted)]"
            >
              {t("timeline.showing", {
                shown: filteredEntries.length,
                total: entries.length,
              })}
            </p>
          ) : null}

          <div className="space-y-8">
            {groups.map((group) => (
              <section key={group.key} aria-label={group.label}>
                <div className="mb-5 flex items-center gap-3">
                  <h3 className="inline-flex items-center rounded-md bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                    {dayLabel(group.label, formatDate, t)}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-[var(--border-subtle)]"
                  />
                  <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {group.items.length}{" "}
                    {group.items.length === 1
                      ? t("timeline.eventOne")
                      : t("timeline.eventMany")}
                  </span>
                </div>

                <ol>
                  {group.items.map((entry, index) => (
                    <TimelineEntry
                      key={entry.id}
                      entry={entry}
                      entityLabel={resolvedEntityLabel}
                      isLast={index === group.items.length - 1}
                    />
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function TimelineLoading() {
  const { t } = useI18n();

  return (
    <div className="px-6 py-6 sm:px-7">
      <p className="sr-only" role="status">
        {t("timeline.loading")}
      </p>
      <div className="space-y-6">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex animate-pulse gap-3.5">
            <span className="h-7 w-7 shrink-0 rounded-full bg-[var(--surface-muted)]" />
            <div className="min-w-0 flex-1 space-y-2.5 pt-0.5">
              <span className="block h-3.5 w-1/2 rounded bg-[var(--surface-muted)]" />
              <span className="block h-12 w-full rounded-lg bg-[var(--surface-inset)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimelineEmpty({ entityLabel }: { entityLabel: string }) {
  const { t } = useI18n();

  return (
    <div className="px-6 py-14 text-center sm:px-7">
      <ClockIcon
        className="mx-auto h-7 w-7 text-[var(--text-placeholder)]"
        aria-hidden="true"
      />
      <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
        {t("timeline.emptyTitle")}
      </p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[var(--text-muted)]">
        {t("timeline.emptyBody", { entity: entityLabel })}
      </p>
    </div>
  );
}

function groupEntriesByDay(
  entries: HistoryEntry[],
  formatDate: (input: string | Date) => string,
): TimelineGroup[] {
  const groups = new Map<string, TimelineGroup>();

  for (const entry of entries) {
    const label = formatDate(entry.createdAt);
    const key = label;
    const group = groups.get(key);
    if (group) {
      group.items.push(entry);
    } else {
      groups.set(key, { key, label, items: [entry] });
    }
  }

  return Array.from(groups.values());
}

function dayLabel(
  label: string,
  formatDate: (input: string | Date) => string,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
): string {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (label === formatDate(today)) {
    return `${t("timeline.today")} · ${label}`;
  }
  if (label === formatDate(yesterday)) {
    return `${t("timeline.yesterday")} · ${label}`;
  }
  return label;
}
