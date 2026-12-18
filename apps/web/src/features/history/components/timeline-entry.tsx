"use client";

import {
  ArrowRightIcon,
  PencilLineIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import type { ReactNode } from "react";
import { CrmAvatar } from "@/components/crm/crm-avatar";
import { useI18n } from "@/lib/i18n/i18n-context";
import { formatOrgDate } from "@/lib/i18n/locales";
import type { TranslationKey } from "@/lib/i18n/messages";
import type {
  HistoryAction,
  HistoryChange,
  HistoryEntry,
} from "../history.types";
import { getHistoryFieldLabel } from "../history.labels";

const ACTION_META: Record<
  HistoryAction,
  {
    icon: typeof PlusIcon;
    labelKey: TranslationKey;
  }
> = {
  CREATED: {
    icon: PlusIcon,
    labelKey: "timeline.actionLabel.created",
  },
  UPDATED: {
    icon: PencilLineIcon,
    labelKey: "timeline.actionLabel.edited",
  },
  DELETED: {
    icon: Trash2Icon,
    labelKey: "timeline.actionLabel.deleted",
  },
};

export function TimelineEntry({
  entry,
  entityLabel,
  isLast = false,
}: {
  entry: HistoryEntry;
  entityLabel: string;
  isLast?: boolean;
}) {
  const {
    t,
    locale,
    timeFormat,
    timezone,
    formatDate,
    formatDateTime,
  } = useI18n();
  const meta = ACTION_META[entry.action];
  const ActionIcon = meta.icon;
  const actorName = entry.actor?.name ?? t("common.system");
  const changeCount = entry.changes.length;

  const timeLabel = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: timeFormat !== "24h",
    timeZone: timezone,
  }).format(new Date(entry.createdAt));

  return (
    <li className={`relative pl-10 ${isLast ? "pb-1" : "pb-6"}`}>
      {!isLast ? (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-[13px] top-7 w-px bg-[var(--border-subtle)]"
        />
      ) : null}

      <span
        data-action={entry.action}
        title={t(meta.labelKey)}
        className="timeline-node absolute left-0 top-0"
      >
        <ActionIcon className="h-3.5 w-3.5" aria-hidden="true" />
      </span>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex min-w-0 items-center gap-2">
            <CrmAvatar
              name={entry.actor?.name ?? ""}
              size="xs"
              className="h-6 w-6 text-[10px]"
            />
            <p className="min-w-0 text-sm leading-6 text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-primary)]">
                {actorName}
              </span>{" "}
              {describeAction(entry, entityLabel, changeCount, t)}
              {entry.isBulk ? (
                <span className="ml-2 inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  {t("timeline.bulkBadge")}
                </span>
              ) : null}
            </p>
          </div>

          <time
            dateTime={entry.createdAt}
            title={formatDateTime(entry.createdAt)}
            className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]"
          >
            {timeLabel}
          </time>
        </div>

        {changeCount > 0 ? (
          <div className="mt-2.5 overflow-hidden rounded-lg bg-[var(--surface-inset)]">
            <ul className="divide-y divide-[var(--border-subtle)]">
              {entry.changes.map((change) => (
                <TimelineChangeRow
                  key={`${entry.id}-${change.field}`}
                  change={change}
                  formatDate={formatDate}
                  formatDateTime={formatDateTime}
                />
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </li>
  );
}

function describeAction(
  entry: HistoryEntry,
  entityLabel: string,
  changeCount: number,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
): ReactNode {
  if (entry.action === "CREATED") {
    return (
      <>
        {t("timeline.action.created")} {entityLabel}
      </>
    );
  }
  if (entry.action === "DELETED") {
    return (
      <>
        {t("timeline.action.deleted")} {entityLabel}
      </>
    );
  }
  if (changeCount === 0) {
    return (
      <>
        {t("timeline.action.editedThis")} {entityLabel}
      </>
    );
  }

  const key = entry.isBulk
    ? changeCount === 1
      ? "timeline.action.bulkOne"
      : "timeline.action.bulkMany"
    : changeCount === 1
      ? "timeline.action.editedOne"
      : "timeline.action.editedMany";

  return <>{t(key, { count: changeCount })}</>;
}

function TimelineChangeRow({
  change,
  formatDate,
  formatDateTime,
}: {
  change: HistoryChange;
  formatDate: (value: string | Date) => string;
  formatDateTime: (value: string | Date) => string;
}) {
  const { locale, t, dateFormat } = useI18n();
  const from = formatChangeValue(
    change.from,
    change.kind,
    formatDate,
    formatDateTime,
    locale,
    dateFormat,
  );
  const to = formatChangeValue(
    change.to,
    change.kind,
    formatDate,
    formatDateTime,
    locale,
    dateFormat,
  );
  const notSetLabel = t("timeline.notSet");

  return (
    <li className="grid grid-cols-1 gap-1 px-3.5 py-2 text-xs sm:grid-cols-[minmax(8.5rem,11.5rem)_1fr] sm:items-baseline sm:gap-3">
      <span className="truncate font-medium text-[var(--text-muted)]">
        {getHistoryFieldLabel(change.field, change.label, locale)}
      </span>

      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        {from ? (
          <span
            title={from}
            className="max-w-56 truncate text-[var(--text-muted)] line-through decoration-[var(--border-strong)]"
          >
            {from}
          </span>
        ) : (
          <span className="italic text-[var(--text-placeholder)]">
            {notSetLabel}
          </span>
        )}

        <ArrowRightIcon
          className="h-3 w-3 shrink-0 text-[var(--text-placeholder)]"
          aria-hidden="true"
        />

        {to ? (
          <span
            title={to}
            className="max-w-64 truncate rounded bg-[var(--surface-card)] px-1.5 py-0.5 font-medium text-[var(--text-primary)] ring-1 ring-inset ring-[var(--border-subtle)]"
          >
            {to}
          </span>
        ) : (
          <span className="italic text-[var(--text-placeholder)]">
            {notSetLabel}
          </span>
        )}
      </div>
    </li>
  );
}

function formatChangeValue(
  value: string | null,
  kind: HistoryChange["kind"],
  formatDate: (value: string | Date) => string,
  formatDateTime: (value: string | Date) => string,
  locale: "en" | "vi",
  dateFormat: string,
): string | null {
  if (!value) return null;
  if (kind === "date") {
    return formatOrgDate(value, { locale, timezone: "UTC", dateFormat });
  }
  if (kind === "datetime") return formatDateTime(value);
  return value;
}
