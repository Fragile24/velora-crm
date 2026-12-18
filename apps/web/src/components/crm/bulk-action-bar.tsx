"use client";

import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarLink,
  ToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import {
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip";
import { CheckIcon, LockIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";
import { useTenant } from "@/lib/tenant-context";

type KnownBulkEntity =
  | "leads"
  | "contacts"
  | "accounts"
  | "deals"
  | "tasks"
  | "meetings"
  | "calls"
  | "campaigns"
  | "records";

const KNOWN_ENTITIES = new Set<string>([
  "leads",
  "contacts",
  "accounts",
  "deals",
  "tasks",
  "meetings",
  "calls",
  "campaigns",
  "records",
]);

const OPEN_OVERLAY_SELECTOR = [
  '[data-slot="dialog-content"]',
  '[data-slot="alert-dialog-content"]',
  '[data-slot="drawer-content"]',
  '[data-slot="select-content"]',
  '[data-slot="menu-content"]',
  "[popover]:popover-open",
].join(",");

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

interface BulkActionBarProps {
  selectedCount: number;
  selectedOnPageCount?: number;
  pageCount: number;
  totalMatching: number;
  selectAllMatching: boolean;
  onSelectAllMatching: (next: boolean) => void;
  onClearSelection: () => void;
  entityLabel?: string;
  children: ReactNode;
}

export function BulkActionBar({
  selectedCount,
  selectedOnPageCount,
  pageCount,
  totalMatching,
  selectAllMatching,
  onSelectAllMatching,
  onClearSelection,
  entityLabel = "records",
  children,
}: BulkActionBarProps) {
  const { hasFeature, can } = useTenant();
  const { t } = useI18n();
  const bulkActionsEnabled = hasFeature("bulkActions");
  const canReadBilling = can("billing:read");

  const isOpen = selectedCount > 0 || selectAllMatching;
  const effectiveCount = selectAllMatching ? totalMatching : selectedCount;
  const pageSelectedCount = selectedOnPageCount ?? selectedCount;

  const [lastVisibleCount, setLastVisibleCount] = useState(effectiveCount);
  if (effectiveCount > 0 && effectiveCount !== lastVisibleCount) {
    setLastVisibleCount(effectiveCount);
  }
  const displayCount = isOpen ? effectiveCount : lastVisibleCount;

  const normalizedEntity = entityLabel.trim().toLowerCase();
  const resolvedEntity = KNOWN_ENTITIES.has(normalizedEntity)
    ? t(
        `bulk.entity.${normalizedEntity as KnownBulkEntity}.${displayCount === 1 ? "one" : "other"}` as TranslationKey,
      )
    : entityLabel;

  const resolvedPluralEntity = KNOWN_ENTITIES.has(normalizedEntity)
    ? t(
        `bulk.entity.${normalizedEntity as KnownBulkEntity}.other` as TranslationKey,
      )
    : entityLabel;

  const canExpandToAll =
    isOpen &&
    bulkActionsEnabled &&
    !selectAllMatching &&
    pageCount > 0 &&
    pageSelectedCount === pageCount &&
    totalMatching > pageCount;

  const showSelectAllBanner = canExpandToAll || selectAllMatching;

  const statusMessage = isOpen
    ? selectAllMatching
      ? t("bulk.allMatchingSelected", {
          total: totalMatching,
          entity: resolvedPluralEntity,
        })
      : `${displayCount} ${t("bulk.selectedCount", { entity: resolvedEntity })}`
    : lastVisibleCount > 0
      ? t("bulk.clearedStatus")
      : "";

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (isEditableElement(event.target)) return;
      if (document.querySelector(OPEN_OVERLAY_SELECTOR)) return;

      event.preventDefault();
      onClearSelection();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClearSelection]);

  return (
    <>
      <p role="status" className="visually-hidden">
        {statusMessage}
      </p>

      <div
        data-state={isOpen ? "open" : "closed"}
        aria-hidden={!isOpen || undefined}
        inert={!isOpen || undefined}
        className="crm-bulk-bar-wrap no-print"
      >
        <div className="crm-bulk-bar-collapse">
          <div
            role="region"
            aria-label={t("bulk.ariaLabel")}
            className="crm-bulk-bar"
          >
            <div className="flex items-center gap-2 px-3 py-2 sm:gap-2.5 sm:px-3.5">
              <div className="flex shrink-0 items-center gap-2 pl-0.5 text-sm text-[var(--text-primary)]">
                <span className="crm-bulk-count-pill">{displayCount}</span>
                <span className="hidden whitespace-nowrap text-xs font-medium text-[var(--text-secondary)] sm:inline">
                  {t("bulk.selectedCount", { entity: resolvedEntity })}
                </span>
                <span className="whitespace-nowrap text-xs font-medium text-[var(--text-secondary)] sm:hidden">
                  {t("bulk.selectedShort")}
                </span>
              </div>

              <span
                aria-hidden="true"
                className="crm-bulk-divider shrink-0"
              />

              {bulkActionsEnabled ? (
                <Toolbar
                  aria-label={t("bulk.toolbarLabel")}
                  className="crm-bulk-toolbar flex min-w-0 flex-1 items-center gap-1"
                >
                  {children}
                </Toolbar>
              ) : (
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <LockIcon
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <span>{t("bulk.upgradeNotice")}</span>
                  </span>
                  {canReadBilling ? (
                    <Link
                      href="/organization?tab=billing"
                      className="inline-flex h-7 items-center rounded-md bg-[var(--accent)] px-2.5 text-xs font-medium text-[var(--accent-foreground)] no-underline hover:bg-[var(--accent-hover)]"
                    >
                      {t("bulk.viewPlans")}
                    </Link>
                  ) : null}
                </div>
              )}

              <Tooltip>
                <TooltipTrigger
                  type="button"
                  onClick={onClearSelection}
                  aria-label={t("bulk.clear")}
                  className="crm-bulk-btn crm-bulk-btn-clear shrink-0"
                >
                  <XIcon className="h-4 w-4" aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  sideOffset={8}
                  className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                >
                  <span>{t("bulk.clear")}</span>
                  <TooltipShortcut className="rounded border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-1 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    Esc
                  </TooltipShortcut>
                </TooltipContent>
              </Tooltip>
            </div>

            <div
              data-open={showSelectAllBanner ? "true" : "false"}
              className="crm-bulk-bar-banner"
            >
              <div className="crm-bulk-bar-banner-inner">
                {canExpandToAll ? (
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
                    <span>
                      {t("bulk.pageSelected", {
                        count: pageCount,
                        entity: resolvedPluralEntity,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectAllMatching(true)}
                      className="font-semibold text-[var(--accent-text)] underline decoration-[var(--accent-border)] underline-offset-2 hover:decoration-current"
                    >
                      {t("bulk.selectAllMatching", { total: totalMatching })}
                    </button>
                  </div>
                ) : selectAllMatching ? (
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <CheckIcon
                        className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]"
                        aria-hidden="true"
                      />
                      {t("bulk.allMatchingSelected", {
                        total: totalMatching,
                        entity: resolvedPluralEntity,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={onClearSelection}
                      className="font-semibold text-[var(--accent-text)] underline decoration-[var(--accent-border)] underline-offset-2 hover:decoration-current"
                    >
                      {t("bulk.clearAll")}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function BulkActionGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <ToolbarGroup
      aria-label={label}
      className="flex shrink-0 items-center gap-1"
    >
      {children}
    </ToolbarGroup>
  );
}

export function BulkActionButton({
  icon,
  variant = "default",
  disabled,
  onClick,
  children,
}: {
  icon?: ReactNode;
  variant?: "default" | "danger";
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <ToolbarButton
      disabled={disabled}
      onClick={onClick}
      data-tone={variant}
      className="crm-bulk-btn"
    >
      {icon ? (
        <span className="crm-bulk-btn-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </ToolbarButton>
  );
}

export function BulkActionLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <ToolbarLink
      render={<Link href={href} />}
      className="crm-bulk-btn no-underline"
    >
      {icon ? (
        <span className="crm-bulk-btn-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </ToolbarLink>
  );
}

export function BulkActionSeparator() {
  return <ToolbarSeparator className="crm-bulk-divider mx-0.5 shrink-0" />;
}
