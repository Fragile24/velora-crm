"use client";

import {
  BriefcaseBusinessIcon,
  CheckCircle2Icon,
  ContactIcon,
  ListTodoIcon,
  UsersRoundIcon,
} from "lucide-react";

export function OnboardingFinishStep({
  profileName,
  workspaceConfigured,
  invitedCount,
  hasWorkspaceStep,
  hasTeamStep,
  onLaunch,
}: {
  profileName: string;
  workspaceConfigured: boolean;
  invitedCount: number;
  hasWorkspaceStep: boolean;
  hasTeamStep: boolean;
  onLaunch: (path: string) => void;
}) {
  const firstName = profileName.trim().split(/\s+/)[0] || "there";

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
        <p className="text-sm font-semibold text-emerald-900">
          You&apos;re all set, {firstName}.
        </p>
        <ul className="mt-3 space-y-2 text-sm text-emerald-900">
          <li className="flex items-center gap-2">
            <CheckCircle2Icon
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>Your profile is ready.</span>
          </li>
          {hasWorkspaceStep ? (
            <li className="flex items-center gap-2">
              <CheckCircle2Icon
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                {workspaceConfigured
                  ? "Workspace defaults are configured."
                  : "Workspace defaults can be configured later."}
              </span>
            </li>
          ) : null}
          {hasTeamStep ? (
            <li className="flex items-center gap-2">
              <CheckCircle2Icon
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                {invitedCount > 0
                  ? `${invitedCount} teammate invitation${invitedCount === 1 ? "" : "s"} sent.`
                  : "Team invitations can be sent later."}
              </span>
            </li>
          ) : null}
        </ul>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Start here</h3>
        <p className="mt-1 text-sm text-slate-500">
          Add your first records, or go straight to the workspace.
        </p>

        <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
          <ShortcutRow
            icon={UsersRoundIcon}
            label="Add your first lead"
            description="Capture a prospect and start qualifying."
            onClick={() => onLaunch("/leads/new")}
          />
          <ShortcutRow
            icon={BriefcaseBusinessIcon}
            label="Open a deal"
            description="Track value, stage, and the next close date."
            onClick={() => onLaunch("/deals/new")}
          />
          <ShortcutRow
            icon={ContactIcon}
            label="Add a contact"
            description="Keep the people behind each account close."
            onClick={() => onLaunch("/contacts/new")}
          />
          <ShortcutRow
            icon={ListTodoIcon}
            label="Plan a follow-up"
            description="Turn the next conversation into a task."
            onClick={() => onLaunch("/tasks/new")}
          />
        </div>
      </div>
    </div>
  );
}

function ShortcutRow({
  icon: Icon,
  label,
  description,
  onClick,
}: {
  icon: typeof UsersRoundIcon;
  label: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-start gap-3 px-4 py-3 text-left first:rounded-t-lg last:rounded-b-lg hover:bg-slate-50"
    >
      <Icon
        className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-900">
          {label}
        </span>
        <span className="mt-0.5 block text-xs leading-5 text-slate-500">
          {description}
        </span>
      </span>
    </button>
  );
}
