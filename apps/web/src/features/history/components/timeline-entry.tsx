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
    badgeClass: string;
    labelKey: TranslationKey;
  }
> = {
  CREATED: {
    icon: PlusIcon,
    badgeClass: "bg-emerald-100 text-emerald-700 ring-emerald-50",
    labelKey: "timeline.actionLabel.created",
  },
  UPDATED: {
    icon: PencilLineIcon,
    badgeClass: "bg-blue-100 text-blue-700 ring-blue-50",
    labelKey: "timeline.actionLabel.edited",
  },
  DELETED: {
    icon: Trash2Icon,
    badgeClass: "bg-red-100 text-red-700 ring-red-50",
    labelKey: "timeline.actionLabel.deleted",
  },
};

export function TimelineEntry({
  entry,
  entityLabel,
}: {
  entry: HistoryEntry;
  entityLabel: string;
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
    <li className="flex gap-4 px-6 py-4 transition-colors hover:bg-slate-50/60 sm:px-8">
      <div className="relative mt-0.5 shrink-0">
        <CrmAvatar name={entry.actor?.name ?? ""} size="sm" />
        <span
          className={`absolute -bottom-1 -right-1 inline-flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-white ${meta.badgeClass}`}
          title={t(meta.labelKey)}
        >
          <ActionIcon className="h-3 w-3" aria-hidden="true" />
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <p className="min-w-0 text-sm leading-6 text-slate-600">
            <span className="font-semibold text-slate-900">{actorName}</span>{" "}
            {describeAction(entry, entityLabel, changeCount, t)}
            {entry.isBulk ? (
              <span className="ml-2 inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                {t("timeline.bulkBadge")}
              </span>
            ) : null}
          </p>
          <time
            dateTime={entry.createdAt}
            title={formatDateTime(entry.createdAt)}
            className="shrink-0 font-mono text-xs text-slate-500"
          >
            {timeLabel}
          </time>
        </div>

        {changeCount > 0 ? (
          <ul className="mt-2.5 space-y-1.5">
            {entry.changes.map((change) => (
              <TimelineChangeRow
                key={`${entry.id}-${change.field}`}
                change={change}
                formatDate={formatDate}
                formatDateTime={formatDateTime}
              />
            ))}
          </ul>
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
  const { locale, t } = useI18n();
  const from = formatChangeValue(
    change.from,
    change.kind,
    formatDate,
    formatDateTime,
  );
  const to = formatChangeValue(
    change.to,
    change.kind,
    formatDate,
    formatDateTime,
  );

  return (
    <li className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="font-medium text-slate-700">
        {getHistoryFieldLabel(change.field, change.label, locale)}
      </span>
      <ValuePill value={from} notSetLabel={t("timeline.notSet")} />
      <ArrowRightIcon
        className="h-3.5 w-3.5 shrink-0 text-slate-300"
        aria-hidden="true"
      />
      <ValuePill value={to} emphasized notSetLabel={t("timeline.notSet")} />
    </li>
  );
}

function ValuePill({
  value,
  emphasized = false,
  notSetLabel = "Not set",
}: {
  value: string | null;
  emphasized?: boolean;
  notSetLabel?: string;
}) {
  if (!value) {
    return (
      <span className="rounded-md bg-slate-50 px-2 py-0.5 text-slate-400 italic ring-1 ring-slate-200 ring-inset">
        {notSetLabel}
      </span>
    );
  }

  return (
    <span
      title={value}
      className={`inline-block max-w-60 truncate rounded-md px-2 py-0.5 ring-1 ring-inset ${
        emphasized
          ? "bg-blue-50 font-medium text-blue-800 ring-blue-100"
          : "bg-white text-slate-600 ring-slate-200"
      }`}
    >
      {value}
    </span>
  );
}

function formatChangeValue(
  value: string | null,
  kind: HistoryChange["kind"],
  formatDate: (value: string | Date) => string,
  formatDateTime: (value: string | Date) => string,
): string | null {
  if (!value) return null;
  if (kind === "date") return formatDate(value);
  if (kind === "datetime") return formatDateTime(value);
  return value;
}
