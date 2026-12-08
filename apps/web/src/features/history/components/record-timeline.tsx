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
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  HistoryIcon,
  SearchIcon,
  SearchXIcon,
  UsersIcon,
} from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";
import { useTenant } from "@/lib/tenant-context";
import { listRecordHistory } from "../history.api";
import type {
  HistoryAction,
  HistoryEntityType,
  HistoryEntry,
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
  const actionFilters = ACTION_FILTER_KEYS.map((item) => ({
    value: item.value,
    label: t(item.labelKey),
  }));

  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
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
      })
      .catch((err) => {
        if (!active || controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : t("timeline.failed"),
        );
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [canRead, entityId, entityType, refreshTick, t, tenantSlug]);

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

  if (!canRead) {
    return null;
  }

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={loading}
      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <div className="border-b border-slate-200 px-6 py-5 sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <HistoryIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id={headingId}
                className="text-base font-semibold tracking-tight text-slate-900"
              >
                {t("timeline.title")}
              </h2>
              <p className="mt-0.5 max-w-xl text-sm leading-6 text-slate-500">
                {t("timeline.subtitle", { entity: resolvedEntityLabel })}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("timeline.search")}
                aria-label={t("timeline.searchAria")}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 sm:w-56"
              />
            </div>

            <div className="w-full sm:w-40">
              <Select
                items={actionFilters}
                value={actionFilter}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) {
                    setActionFilter(next as "ALL" | HistoryAction);
                  }
                }}
              >
                <SelectTrigger
                  aria-label={t("timeline.filterAria")}
                  className="flex h-9 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
                >
                  <SelectValue />
                  <ChevronDownIcon
                    className="h-4 w-4 text-slate-500"
                    aria-hidden="true"
                  />
                </SelectTrigger>
                <SelectContent className="min-w-40 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {actionFilters.map((item) => (
                    <SelectItem
                      key={item.value}
                      value={item.value}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      {item.label}
                      <SelectItemIndicator>
                        <CheckIcon
                          className="h-4 w-4 text-blue-700"
                          aria-hidden="true"
                        />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-1 divide-y divide-slate-100 border-b border-slate-200 bg-slate-50/50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <TimelineStat
          label={t("timeline.events")}
          value={String(total)}
          icon={<HistoryIcon className="h-4 w-4" aria-hidden="true" />}
        />
        <TimelineStat
          label={t("timeline.contributors")}
          value={String(contributors)}
          icon={<UsersIcon className="h-4 w-4" aria-hidden="true" />}
        />
        <TimelineStat
          label={t("timeline.lastChange")}
          value={
            lastChange ? formatDateTime(lastChange) : t("timeline.noChangesYet")
          }
          icon={<ClockIcon className="h-4 w-4" aria-hidden="true" />}
        />
      </dl>

      {loading ? (
        <TimelineLoading />
      ) : error ? (
        <div className="px-6 py-10 text-center sm:px-8">
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshTick((tick) => tick + 1);
            }}
            className="mt-3 text-sm font-medium text-blue-700 hover:underline"
          >
            {t("timeline.tryAgain")}
          </button>
        </div>
      ) : entries.length === 0 ? (
        <TimelineEmpty entityLabel={resolvedEntityLabel} />
      ) : filtersActive && filteredEntries.length === 0 ? (
        <div className="px-6 py-12 text-center sm:px-8">
          <SearchXIcon
            className="mx-auto h-8 w-8 text-slate-300"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-medium text-slate-900">
            {t("timeline.noMatchTitle")}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t("timeline.noMatchBody")}
          </p>
          <button
            type="button"
            onClick={() => {
              setActionFilter("ALL");
              setSearch("");
            }}
            className="mt-4 inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t("timeline.clearFilters")}
          </button>
        </div>
      ) : (
        <div>
          {filtersActive ? (
            <p
              role="status"
              className="border-b border-slate-100 bg-white px-6 py-2 text-xs text-slate-500 sm:px-8"
            >
              {t("timeline.showing", {
                shown: filteredEntries.length,
                total: entries.length,
              })}
            </p>
          ) : null}

          {groups.map((group) => (
            <section key={group.key} aria-label={group.label}>
              <div className="flex items-center gap-3 border-b border-slate-100 bg-white px-6 pb-2 pt-4 sm:px-8">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {dayLabel(group.label, formatDate, t)}
                </h3>
                <span className="h-px flex-1 bg-slate-100" />
                <span className="text-xs tabular-nums text-slate-400">
                  {group.items.length}{" "}
                  {group.items.length === 1
                    ? t("timeline.eventOne")
                    : t("timeline.eventMany")}
                </span>
              </div>
              <ol className="divide-y divide-slate-100">
                {group.items.map((entry) => (
                  <TimelineEntry
                    key={entry.id}
                    entry={entry}
                    entityLabel={resolvedEntityLabel}
                  />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

function TimelineStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-6 py-3.5 sm:px-8">
      <span className="text-slate-400">{icon}</span>
      <div className="min-w-0">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </dt>
        <dd
          title={value}
          className="truncate text-sm font-medium tabular-nums text-slate-900"
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

function TimelineLoading() {
  const { t } = useI18n();

  return (
    <div>
      <p className="sr-only" role="status">
        {t("timeline.loading")}
      </p>
      {[0, 1, 2, 3].map((row) => (
        <div
          key={row}
          className="flex animate-pulse gap-4 border-b border-slate-100 px-6 py-4 last:border-b-0 sm:px-8"
        >
          <span className="h-9 w-9 shrink-0 rounded-full bg-slate-100" />
          <div className="min-w-0 flex-1 space-y-2">
            <span className="block h-3.5 w-2/3 rounded bg-slate-100" />
            <span className="block h-6 w-4/5 rounded bg-slate-50" />
          </div>
        </div>
      ))}
    </div>
  );
}

function TimelineEmpty({ entityLabel }: { entityLabel: string }) {
  const { t } = useI18n();

  return (
    <div className="px-6 py-14 text-center sm:px-8">
      <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 ring-1 ring-slate-200">
        <ClockIcon className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-medium text-slate-900">
        {t("timeline.emptyTitle")}
      </p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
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
