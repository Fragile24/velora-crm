"use client";

import { toast } from "@ui-sdk/react/toast";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  LogOutIcon,
  SparklesIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { CrmAvatar } from "@/components/crm/crm-avatar";
import {
  completeAccountOnboarding,
  fetchAccountProfile,
  updateAccountProfile,
} from "@/features/account/account.api";
import {
  bulkCreateOrganizationInvitations,
  fetchOrganizationRoles,
  fetchOrganizationSettings,
  updateOrganizationSettings,
} from "@/features/organization/organization.api";
import type { OrganizationRole } from "@/features/organization/organization.types";
import { useTenant } from "@/lib/tenant-context";
import { OnboardingFinishStep } from "./onboarding-finish-step";
import { OnboardingProfileStep } from "./onboarding-profile-step";
import { OnboardingTeamStep } from "./onboarding-team-step";
import type {
  OnboardingProfileValues,
  OnboardingStepDefinition,
  OnboardingTeamValues,
  OnboardingWorkspaceValues,
} from "../onboarding.types";
import { OnboardingWorkspaceStep } from "./onboarding-workspace-step";

export function OnboardingWizard() {
  const router = useRouter();
  const {
    authStatus,
    sessionUser,
    currentActor,
    activeTenant,
    tenantSlug,
    can,
    refreshWorkspace,
    signOut,
  } = useTenant();

  const [stepIndex, setStepIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workspaceConfigured, setWorkspaceConfigured] = useState(false);
  const [invitedCount, setInvitedCount] = useState(0);
  const [invitesSent, setInvitesSent] = useState(false);
  const [roles, setRoles] = useState<OrganizationRole[]>([]);

  const [profile, setProfile] = useState<OnboardingProfileValues>({
    name: sessionUser?.name ?? "",
    avatarUrl: sessionUser?.avatarUrl ?? "",
    jobTitle: "",
    department: "",
    preferredLocale: sessionUser?.preferredLocale ?? "",
  });
  const [workspace, setWorkspace] = useState<OnboardingWorkspaceValues>({
    name: activeTenant?.name ?? "",
    website: activeTenant?.website ?? "",
    industry: activeTenant?.industry ?? "",
    timezone: activeTenant?.timezone ?? "UTC",
    defaultCurrency: activeTenant?.defaultCurrency ?? "USD",
    dateFormat: activeTenant?.dateFormat ?? "YYYY-MM-DD",
  });
  const [team, setTeam] = useState<OnboardingTeamValues>({
    emails: "",
    roleId: "",
  });

  const headingRef = useRef<HTMLHeadingElement>(null);
  const finishingRef = useRef(false);

  const canManageWorkspace = can("organization:update");
  const canInvite = can("invitations:create");
  const ready =
    authStatus === "authenticated" &&
    Boolean(sessionUser) &&
    Boolean(currentActor);

  const steps = useMemo<OnboardingStepDefinition[]>(() => {
    const list: OnboardingStepDefinition[] = [
      {
        key: "profile",
        label: "Profile",
        title: "Make it yours",
        description:
          "Confirm your name, add a photo, and tell the team what you do.",
      },
    ];

    if (canManageWorkspace) {
      list.push({
        key: "workspace",
        label: "Workspace",
        title: "Set up your workspace",
        description:
          "Choose the defaults your team sees for dates, money, and time.",
      });
    }

    if (canInvite) {
      list.push({
        key: "team",
        label: "Team",
        title: "Bring your team along",
        description:
          "Invite the people who should be working these relationships with you.",
      });
    }

    list.push({
      key: "finish",
      label: "Ready",
      title: "You're ready to go",
      description:
        "Your workspace is set up. Pick a starting point or head straight in.",
    });

    return list;
  }, [canInvite, canManageWorkspace]);

  const currentIndex = Math.min(stepIndex, steps.length - 1);
  const currentStep = steps[currentIndex];
  const isLastStep = currentIndex === steps.length - 1;
  const canSkip =
    currentStep.key === "workspace" || currentStep.key === "team";

  useEffect(() => {
    if (authStatus === "unauthenticated") {
      router.replace("/signin");
      return;
    }
    if (
      authStatus === "authenticated" &&
      sessionUser?.onboardingCompletedAt &&
      !finishingRef.current
    ) {
      router.replace("/");
    }
  }, [authStatus, router, sessionUser]);

  useEffect(() => {
    if (!ready) return;
    let active = true;

    fetchAccountProfile(tenantSlug)
      .then((account) => {
        if (!active) return;
        setProfile({
          name: account.name,
          avatarUrl: account.avatarUrl ?? "",
          jobTitle: account.jobTitle ?? "",
          department: account.department ?? "",
          preferredLocale: account.preferredLocale ?? "",
        });
      })
      .catch(() => {
        // Keep the session defaults if the profile is temporarily unavailable.
      });

    return () => {
      active = false;
    };
  }, [ready, tenantSlug]);

  useEffect(() => {
    if (!ready || !canManageWorkspace) return;
    let active = true;

    fetchOrganizationSettings(tenantSlug)
      .then((settings) => {
        if (!active) return;
        setWorkspace({
          name: settings.name,
          website: settings.website ?? "",
          industry: settings.industry ?? "",
          timezone: settings.timezone,
          defaultCurrency: settings.defaultCurrency,
          dateFormat: settings.dateFormat,
        });
      })
      .catch(() => {
        // Keep the workspace values already available in tenant context.
      });

    return () => {
      active = false;
    };
  }, [canManageWorkspace, ready, tenantSlug]);

  useEffect(() => {
    if (!ready || !canInvite) return;
    let active = true;

    fetchOrganizationRoles(tenantSlug)
      .then((response) => {
        if (!active) return;
        setRoles(response.roles);
        const memberRole =
          response.roles.find((role) => role.slug === "member") ??
          response.roles.find((role) => role.baseRole !== "OWNER");
        if (memberRole) {
          setTeam((current) =>
            current.roleId ? current : { ...current, roleId: memberRole.id },
          );
        }
      })
      .catch(() => {
        // Invitations can still be sent with the default member role.
      });

    return () => {
      active = false;
    };
  }, [canInvite, ready, tenantSlug]);

  useEffect(() => {
    if (ready) headingRef.current?.focus();
  }, [currentIndex, ready]);

  const saveProfile = async () => {
    const name = profile.name.trim();
    if (!name) throw new Error("Enter your name to continue.");

    await updateAccountProfile(tenantSlug, {
      name,
      avatarUrl: profile.avatarUrl.trim() || null,
      jobTitle: profile.jobTitle.trim() || null,
      department: profile.department.trim() || null,
      preferredLocale: profile.preferredLocale || null,
    });
    await refreshWorkspace();
  };

  const saveWorkspace = async () => {
    const name = workspace.name.trim();
    if (!name) throw new Error("Enter your workspace name to continue.");

    await updateOrganizationSettings(tenantSlug, {
      name,
      website: workspace.website.trim() || null,
      industry: workspace.industry.trim() || null,
      timezone: workspace.timezone,
      defaultCurrency: workspace.defaultCurrency,
      dateFormat: workspace.dateFormat,
    });
    setWorkspaceConfigured(true);
    await refreshWorkspace();
  };

  const saveTeam = async () => {
    const emails = team.emails
      .split(/[\n,;]+/)
      .map((email) => email.trim())
      .filter(Boolean);

    if (invitesSent || emails.length === 0) return;

    const selectedRole = roles.find((role) => role.id === team.roleId);
    const result = await bulkCreateOrganizationInvitations(tenantSlug, {
      emails,
      role: selectedRole?.baseRole ?? "MEMBER",
      organizationRoleId: selectedRole?.id ?? null,
      expiresInDays: 7,
    });

    setInvitesSent(true);
    setInvitedCount(result.created.length);
    if (result.created.length > 0) {
      toast.success(
        `Sent ${result.created.length} invitation${result.created.length === 1 ? "" : "s"}`,
      );
    }
    if (result.skipped.length > 0) {
      toast.info(
        `${result.skipped.length} email${result.skipped.length === 1 ? "" : "s"} could not be invited`,
      );
    }
  };

  const completeAndGo = async (path: string) => {
    finishingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      await completeAccountOnboarding(tenantSlug);
      await refreshWorkspace();
      router.replace(path);
    } catch (err) {
      finishingRef.current = false;
      setError(
        err instanceof Error ? err.message : "Could not finish onboarding",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();

    if (isLastStep) {
      await completeAndGo("/");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (currentStep.key === "profile") await saveProfile();
      if (currentStep.key === "workspace") await saveWorkspace();
      if (currentStep.key === "team") await saveTeam();
      setStepIndex((current) => Math.min(current + 1, steps.length - 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save this step",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = () => {
    setError(null);
    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  };

  const handleBack = () => {
    setError(null);
    setStepIndex((current) => Math.max(current - 1, 0));
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/signin");
  };

  if (
    authStatus !== "authenticated" ||
    !sessionUser ||
    !currentActor
  ) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-[var(--accent-foreground)] shadow-lg">
            <SparklesIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Preparing your workspace…
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            This will only take a moment.
          </p>
        </div>
      </div>
    );
  }

  const nextLabel = isLastStep
    ? "Enter workspace"
    : currentStep.key === "team" && team.emails.trim() && !invitesSent
      ? "Send invites & continue"
      : "Continue";

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--surface-canvas)]">
      <h1 className="visually-hidden">Get started with Velora CRM</h1>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-24 h-[28rem] w-[28rem] rounded-full bg-blue-600/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 h-[30rem] w-[30rem] rounded-full bg-cyan-500/10 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white">
            <SparklesIcon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-slate-900">
              Velora CRM
            </p>
            <p className="text-xs text-slate-500">
              {activeTenant?.name ?? tenantSlug}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 py-1 pl-1 pr-3">
            <CrmAvatar
              src={sessionUser.avatarUrl}
              name={sessionUser.name}
              size="xs"
            />
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-900">
                {sessionUser.name}
              </p>
              <p className="text-xs text-slate-500">
                {currentActor.roleName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          >
            <LogOutIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl gap-6 px-4 pb-12 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
        <aside className="hidden flex-col gap-8 pt-4 lg:flex">
          <div>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-slate-900">
              Welcome to {activeTenant?.name ?? "your workspace"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              A few quick steps to make Velora yours. Everything here can be
              changed later.
            </p>
          </div>

          <nav aria-label="Onboarding progress">
            <ol className="space-y-4">
              {steps.map((step, index) => {
                const isComplete = index < currentIndex;
                const isCurrent = index === currentIndex;
                return (
                  <li
                    key={step.key}
                    aria-current={isCurrent ? "step" : undefined}
                    className="flex items-center gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                        isComplete
                          ? "border-blue-700 bg-blue-700 text-white"
                          : isCurrent
                            ? "border-blue-700 bg-white text-blue-700 ring-2 ring-blue-600/15"
                            : "border-slate-300 bg-white text-slate-400"
                      }`}
                    >
                      {isComplete ? (
                        <CheckIcon className="h-4 w-4" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          isCurrent ? "text-slate-900" : "text-slate-600"
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-xs text-slate-400">
                        {isComplete
                          ? "Completed"
                          : isCurrent
                            ? "In progress"
                            : "Up next"}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="mt-auto rounded-xl border border-slate-200 bg-white/70 p-4">
            <p className="text-sm font-medium text-slate-900">
              Nothing is permanent
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Update your profile in Account settings and workspace defaults in
              Organization settings whenever you need to.
            </p>
          </div>
        </aside>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[var(--shadow-dialog)]">
          <div className="border-b border-slate-200 px-6 py-6 sm:px-8 sm:py-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-blue-700">
                Step {currentIndex + 1} of {steps.length} · {currentStep.label}
              </p>
              <p className="text-xs text-slate-400 sm:hidden">
                {currentActor.roleName}
              </p>
            </div>

            <progress
              className="onboarding-progress mt-3"
              value={currentIndex + 1}
              max={steps.length}
              aria-label={`Onboarding progress: step ${currentIndex + 1} of ${steps.length}`}
            />

            <h2
              id="onboarding-step-heading"
              ref={headingRef}
              tabIndex={-1}
              className="mt-6 text-2xl font-semibold tracking-tight text-slate-900 focus:outline-none sm:text-3xl"
            >
              {currentStep.title}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              {currentStep.description}
            </p>
          </div>

          <form
            onSubmit={handleNext}
            aria-labelledby="onboarding-step-heading"
          >
            <div
              key={currentStep.key}
              className="crm-surface-enter px-6 py-6 sm:px-8"
            >
              {currentStep.key === "profile" ? (
                <OnboardingProfileStep
                  values={profile}
                  onChange={(field, value) =>
                    setProfile((current) => ({ ...current, [field]: value }))
                  }
                />
              ) : null}

              {currentStep.key === "workspace" ? (
                <OnboardingWorkspaceStep
                  values={workspace}
                  onChange={(field, value) =>
                    setWorkspace((current) => ({ ...current, [field]: value }))
                  }
                />
              ) : null}

              {currentStep.key === "team" ? (
                <OnboardingTeamStep
                  values={team}
                  roles={roles.filter(
                    (role) =>
                      currentActor.baseRole === "OWNER" ||
                      role.baseRole !== "OWNER",
                  )}
                  onChange={(field, value) =>
                    setTeam((current) => ({ ...current, [field]: value }))
                  }
                />
              ) : null}

              {currentStep.key === "finish" ? (
                <OnboardingFinishStep
                  profileName={profile.name}
                  workspaceConfigured={workspaceConfigured}
                  invitedCount={invitedCount}
                  hasWorkspaceStep={canManageWorkspace}
                  hasTeamStep={canInvite}
                  onLaunch={(path) => void completeAndGo(path)}
                />
              ) : null}
            </div>

            {error ? (
              <div className="px-6 pb-2 sm:px-8">
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
                >
                  {error}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 sm:px-8">
              <button
                type="button"
                onClick={handleBack}
                disabled={currentIndex === 0 || saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:invisible"
              >
                <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {canSkip ? (
                  <button
                    type="button"
                    onClick={handleSkip}
                    disabled={saving}
                    className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
                  >
                    {currentStep.key === "team"
                      ? "Skip invites"
                      : "Skip for now"}
                  </button>
                ) : null}

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  <span>{saving ? "Saving…" : nextLabel}</span>
                  {!saving ? (
                    <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                </button>
              </div>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
