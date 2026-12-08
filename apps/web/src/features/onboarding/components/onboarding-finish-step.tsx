"use client";

import {
  BriefcaseBusinessIcon,
  CheckCircle2Icon,
  ContactIcon,
  ListTodoIcon,
  SparklesIcon,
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
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
          <SparklesIcon className="h-4 w-4" aria-hidden="true" />
          <span>Welcome aboard, {firstName}.</span>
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
          Jump straight into the work that matters most.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onLaunch("/leads/new")}
            className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <UsersRoundIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                Add your first lead
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                Capture a prospect and start qualifying.
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onLaunch("/deals/new")}
            className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <BriefcaseBusinessIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                Open a deal
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                Track value, stage, and the next close date.
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onLaunch("/contacts/new")}
            className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <ContactIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                Add a contact
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                Keep the people behind each account close.
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onLaunch("/tasks/new")}
            className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
              <ListTodoIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                Plan a follow-up
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                Turn the next conversation into a task.
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
