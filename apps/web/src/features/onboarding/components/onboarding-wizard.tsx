"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  LogOutIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { BrandMark } from "@/components/crm/brand-mark";
import { ComingSoonView } from "@/components/crm/coming-soon-view";
import { LanguageSwitcher } from "@/components/crm/language-switcher";
import { ThemeToggleButton } from "@/components/crm/theme-toggle";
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
import { useI18n } from "@/lib/i18n/i18n-context";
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
  const { t } = useI18n();
  const {
    authStatus,
    sessionUser,
    currentActor,
    activeTenant,
    tenantSlug,
    can,
    refreshWorkspace,
    signOut,
    releaseStatus,
    releaseLoaded,
    sessionChecked,
    workspaceError,
    retryWorkspace,
    tenants,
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
  const isBlockedByPreLaunch = Boolean(
    releaseLoaded &&
      releaseStatus &&
      !releaseStatus.isReleased &&
      !sessionUser?.isPlatformAdmin,
  );

  const firstName =
    profile.name.trim().split(/\s+/)[0] ||
    sessionUser?.name?.trim().split(/\s+/)[0] ||
    "";

  const steps = useMemo<OnboardingStepDefinition[]>(() => {
    const list: OnboardingStepDefinition[] = [
      {
        key: "profile",
        label: t("onboarding.step.profile.label"),
        title: t("onboarding.step.profile.title"),
        description: t("onboarding.step.profile.desc"),
      },
    ];

    if (canManageWorkspace) {
      list.push({
        key: "workspace",
        label: t("onboarding.step.workspace.label"),
        title: t("onboarding.step.workspace.title"),
        description: t("onboarding.step.workspace.desc"),
      });
    }

    if (canInvite) {
      list.push({
        key: "team",
        label: t("onboarding.step.team.label"),
        title: t("onboarding.step.team.title"),
        description: t("onboarding.step.team.desc"),
      });
    }

    list.push({
      key: "finish",
      label: t("onboarding.step.finish.label"),
      title: t("onboarding.step.finish.title", { name: firstName || "there" }),
      description: t("onboarding.step.finish.desc"),
    });

    return list;
  }, [canInvite, canManageWorkspace, firstName, t]);

  const currentIndex = Math.min(stepIndex, steps.length - 1);
  const currentStep = steps[currentIndex];
  const isLastStep = currentIndex === steps.length - 1;
  const canSkip =
    currentStep.key === "workspace" || currentStep.key === "team";

  useEffect(() => {
    if (!releaseLoaded || !sessionChecked) return;
    if (isBlockedByPreLaunch) return;
    if (authStatus === "unauthenticated") {
      router.replace("/signin");
      return;
    }
    if (
      authStatus === "authenticated" &&
      (sessionUser?.isPlatformAdmin || sessionUser?.isBillingReviewer) &&
      tenants.length === 0
    ) {
      router.replace("/platform-admin");
      return;
    }
    if (
      authStatus === "authenticated" &&
      sessionUser?.onboardingCompletedAt &&
      !finishingRef.current
    ) {
      router.replace("/");
    }
  }, [
    authStatus,
    isBlockedByPreLaunch,
    releaseLoaded,
    router,
    sessionChecked,
    sessionUser,
    tenants.length,
  ]);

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
      .catch(() => undefined);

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
      .catch(() => undefined);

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
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [canInvite, ready, tenantSlug]);

  useEffect(() => {
    if (ready) headingRef.current?.focus();
  }, [currentIndex, ready]);

  const saveProfile = async () => {
    const name = profile.name.trim();
    if (!name) throw new Error(t("onboarding.profile.nameRequired"));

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
    if (!name) throw new Error(t("onboarding.workspace.nameRequired"));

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
        t("onboarding.team.sentToast", { count: result.created.length }),
      );
    }
    if (result.skipped.length > 0) {
      toast.info(
        t("onboarding.team.skippedToast", { count: result.skipped.length }),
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
        err instanceof Error ? err.message : t("onboarding.error.finish"),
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
        err instanceof Error ? err.message : t("onboarding.error.saveStep"),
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

  const handleJumpToStep = (index: number) => {
    if (saving || index >= currentIndex) return;
    setError(null);
    setStepIndex(index);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/signin");
  };

  if (releaseLoaded && sessionChecked && isBlockedByPreLaunch) {
    return <ComingSoonView status={releaseStatus} />;
  }

  if (workspaceError && !currentActor) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] px-4 py-12 text-[var(--text-primary)]">
        <div
          role="alert"
          className="crm-surface-card w-full max-w-md rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6 sm:p-7"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <BrandMark className="h-7 w-7" />
            <span>Velora CRM</span>
          </div>
          <h1 className="mt-5 text-lg font-semibold text-[var(--text-primary)]">
            Could not load your workspace
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-[var(--text-muted)]">
            {workspaceError}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={retryWorkspace}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
            >
              <span>Try again</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
            >
              <LogOutIcon className="h-4 w-4" aria-hidden="true" />
              <span>{t("onboarding.action.signOut")}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (
    authStatus !== "authenticated" ||
    !sessionUser ||
    !currentActor
  ) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] px-4">
        <div className="flex items-center gap-3">
          <BrandMark className="h-8 w-8" />
          <p className="text-sm font-medium text-[var(--text-muted)]">
            {t("onboarding.preparing")}
          </p>
        </div>
      </div>
    );
  }

  const nextLabel = isLastStep
    ? t("onboarding.action.enterWorkspace")
    : currentStep.key === "team" && team.emails.trim() && !invitesSent
      ? t("onboarding.action.sendAndContinue")
      : t("onboarding.action.continue");

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <h1 className="visually-hidden">{t("onboarding.pageHeading")}</h1>

      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 text-sm">
          <BrandMark className="h-7 w-7" />
          <span className="font-semibold tracking-tight text-[var(--text-primary)]">
            Velora CRM
          </span>
          {activeTenant?.name ? (
            <>
              <span
                aria-hidden="true"
                className="hidden text-[var(--border-strong)] sm:inline"
              >
                /
              </span>
              <span className="hidden truncate text-[var(--text-muted)] sm:inline">
                {activeTenant.name}
              </span>
            </>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher compact />
          <ThemeToggleButton />
          <button
            type="button"
            onClick={() => void handleSignOut()}
            aria-label={t("onboarding.action.signOut")}
            title={t("onboarding.action.signOut")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] text-[var(--text-muted)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)]"
          >
            <LogOutIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-start px-4 pb-16 pt-4 sm:px-6 sm:pt-10">
        <nav aria-label={t("onboarding.progressLabel")} className="mb-5">
          <div className="flex items-center justify-between gap-2">
            <ol className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
              {steps.map((step, index) => {
                const isComplete = index < currentIndex;
                const isCurrent = index === currentIndex;
                return (
                  <li
                    key={step.key}
                    aria-current={isCurrent ? "step" : undefined}
                    className="flex min-w-0 items-center gap-1.5 sm:gap-2"
                  >
                    {index > 0 ? (
                      <span
                        aria-hidden="true"
                        className="h-px w-3 shrink-0 bg-[var(--border-strong)] sm:w-5"
                      />
                    ) : null}
                    {isComplete ? (
                      <button
                        type="button"
                        onClick={() => handleJumpToStep(index)}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-foreground)]"
                        >
                          <CheckIcon className="h-3 w-3" />
                        </span>
                        <span className="hidden sm:inline">{step.label}</span>
                      </button>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 px-1 py-0.5 text-xs ${
                          isCurrent
                            ? "font-semibold text-[var(--text-primary)]"
                            : "font-medium text-[var(--text-muted)]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
                            isCurrent
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                              : "border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-muted)]"
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span
                          className={isCurrent ? "inline" : "hidden sm:inline"}
                        >
                          {step.label}
                        </span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>

            <span className="shrink-0 font-mono text-xs text-[var(--text-muted)]">
              {currentIndex + 1}/{steps.length}
            </span>
          </div>

          <progress
            className="onboarding-progress mt-3"
            value={currentIndex + 1}
            max={steps.length}
            aria-label={t("onboarding.progressAria", {
              current: currentIndex + 1,
              total: steps.length,
            })}
          />
        </nav>

        <section className="overflow-hidden rounded-2xl border border-[var(--border-card)] bg-[var(--surface-card)] shadow-[var(--shadow-card)]">
          <div className="border-b border-[var(--border-subtle)] px-6 py-5 sm:px-8 sm:py-6">
            <h2
              id="onboarding-step-heading"
              ref={headingRef}
              tabIndex={-1}
              className="text-xl font-semibold tracking-tight text-[var(--text-primary)] focus:outline-none sm:text-2xl"
            >
              {currentStep.title}
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[var(--text-muted)]">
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
                  onChange={(field, value) => {
                    setTeam((current) => ({ ...current, [field]: value }));
                    if (field === "emails") setInvitesSent(false);
                  }}
                />
              ) : null}

              {currentStep.key === "finish" ? (
                <OnboardingFinishStep
                  workspaceConfigured={workspaceConfigured}
                  invitedCount={invitedCount}
                  hasWorkspaceStep={canManageWorkspace}
                  hasTeamStep={canInvite}
                  onLaunch={(path) => void completeAndGo(path)}
                />
              ) : null}
            </div>

            {error ? (
              <div className="px-6 pb-4 sm:px-8">
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
                >
                  <AlertCircleIcon
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-6 py-4 sm:px-8">
              <button
                type="button"
                onClick={handleBack}
                disabled={currentIndex === 0 || saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:invisible"
              >
                <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
                <span>{t("onboarding.action.back")}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {canSkip ? (
                  <button
                    type="button"
                    onClick={handleSkip}
                    disabled={saving}
                    className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  >
                    {currentStep.key === "team"
                      ? t("onboarding.action.skipInvites")
                      : t("onboarding.action.skip")}
                  </button>
                ) : null}

                <Button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  <span>
                    {saving ? t("onboarding.action.saving") : nextLabel}
                  </span>
                  {!saving ? (
                    <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
