"use client";

import {
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  CheckIcon,
  ContactIcon,
  ListTodoIcon,
  UsersRoundIcon,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";

export function OnboardingFinishStep({
  workspaceConfigured,
  invitedCount,
  hasWorkspaceStep,
  hasTeamStep,
  onLaunch,
}: {
  workspaceConfigured: boolean;
  invitedCount: number;
  hasWorkspaceStep: boolean;
  hasTeamStep: boolean;
  onLaunch: (path: string) => void;
}) {
  const { t } = useI18n();

  const summaryItems = [
    {
      key: "profile",
      done: true,
      label: t("onboarding.finish.profileDone"),
    },
    ...(hasWorkspaceStep
      ? [
          {
            key: "workspace",
            done: workspaceConfigured,
            label: workspaceConfigured
              ? t("onboarding.finish.workspaceDone")
              : t("onboarding.finish.workspaceLater"),
          },
        ]
      : []),
    ...(hasTeamStep
      ? [
          {
            key: "team",
            done: invitedCount > 0,
            label:
              invitedCount > 0
                ? t("onboarding.finish.teamDone", { count: invitedCount })
                : t("onboarding.finish.teamLater"),
          },
        ]
      : []),
  ];

  const shortcuts = [
    {
      path: "/leads/new",
      icon: UsersRoundIcon,
      label: t("onboarding.finish.leadTitle"),
      description: t("onboarding.finish.leadDesc"),
    },
    {
      path: "/deals/new",
      icon: BriefcaseBusinessIcon,
      label: t("onboarding.finish.dealTitle"),
      description: t("onboarding.finish.dealDesc"),
    },
    {
      path: "/contacts/new",
      icon: ContactIcon,
      label: t("onboarding.finish.contactTitle"),
      description: t("onboarding.finish.contactDesc"),
    },
    {
      path: "/tasks/new",
      icon: ListTodoIcon,
      label: t("onboarding.finish.taskTitle"),
      description: t("onboarding.finish.taskDesc"),
    },
  ];

  return (
    <div className="space-y-6">
      <ul className="space-y-2.5 text-sm">
        {summaryItems.map((item) => (
          <li
            key={item.key}
            className="flex items-center gap-2.5 text-[var(--text-secondary)]"
          >
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                item.done
                  ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
              }`}
            >
              <CheckIcon className="h-3 w-3" />
            </span>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-sm font-medium text-[var(--text-primary)]">
          {t("onboarding.finish.startHeading")}
        </h3>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {t("onboarding.finish.startSubheading")}
        </p>

        <div className="mt-3 divide-y divide-[var(--border-subtle)]">
          {shortcuts.map(({ path, icon: Icon, label, description }) => (
            <button
              key={path}
              type="button"
              onClick={() => onLaunch(path)}
              className="group flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[var(--surface-hover)] -mx-2.5 px-2.5 rounded-lg"
            >
              <span className="flex min-w-0 items-start gap-3">
                <Icon
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-[var(--text-primary)]">
                    {label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-[var(--text-muted)]">
                    {description}
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className="h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
