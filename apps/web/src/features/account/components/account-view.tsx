"use client";

import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { toast } from "@ui-sdk/react/toast";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  KeyRoundIcon,
  LaptopIcon,
  LogOutIcon,
  MapPinIcon,
  ShieldCheckIcon,
  UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AvatarUploadField } from "@/components/crm/avatar-upload-field";
import { CrmAvatar } from "@/components/crm/crm-avatar";
import {
  CRM_FORM_BODY_CLASS,
  CRM_FORM_INPUT_CLASS,
  CRM_FORM_SECTION_CLASS,
  CRM_FORM_SELECT_CONTENT_CLASS,
  CRM_FORM_SELECT_ITEM_CLASS,
  CRM_FORM_SELECT_TRIGGER_CLASS,
  CRM_FORM_TITLE_CLASS,
} from "@/components/crm/form-styles";
import { useI18n } from "@/lib/i18n/i18n-context";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import { useTenant } from "@/lib/tenant-context";
import {
  changeAccountPassword,
  fetchAccountProfile,
  updateAccountProfile,
} from "../account.api";
import type { AccountProfile } from "../account.types";

const LOCALE_CHOICES = SUPPORTED_LOCALES.map((locale) => ({
  value: locale.code,
  label: `${locale.nativeName} (${locale.name})`,
}));

export function AccountView() {
  const router = useRouter();
  const { tenantSlug, refreshWorkspace, setTenantSlug, signOut } = useTenant();
  const { t, formatDateTime } = useI18n();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAccountProfile(tenantSlug)
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : t("account.loadFailed"),
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t, tenantSlug]);

  const handleSignOut = async () => {
    await signOut();
    router.replace("/signin");
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-slate-200 bg-white/95">
        <div className="flex w-full flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-7 lg:px-8">
          <div className="min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {t("account.back")}
            </Link>
            <div className="mt-1 flex items-center gap-3">
              <CrmAvatar
                src={profile?.avatarUrl}
                name={profile?.name ?? "Account"}
                size="md"
              />
              <div className="min-w-0">
                <h1 className={CRM_FORM_TITLE_CLASS}>{t("account.title")}</h1>
                <p className="mt-0.5 truncate text-sm text-slate-500">
                  {profile?.email ?? t("account.loading")}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
            <ShieldCheckIcon
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
            {profile?.roleName ?? "Member"} ·{" "}
            {profile?.workspace.name ?? "Workspace"}
          </div>
        </div>
      </div>

      <div className={CRM_FORM_BODY_CLASS}>
        {loading ? (
          <p className="text-sm text-slate-500">{t("account.loading")}</p>
        ) : error || !profile ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircleIcon
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{error ?? t("account.loadFailed")}</span>
          </div>
        ) : (
          <div className="grid gap-7 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,1fr)]">
            <div className="flex flex-col gap-7">
              <ProfileCard
                key={`${profile.memberId}-${profile.workspace.slug}`}
                profile={profile}
                onSaved={async (updated) => {
                  setProfile(updated);
                  await refreshWorkspace();
                }}
              />
              <SecurityCard tenantSlug={tenantSlug} />
            </div>

            <div className="flex flex-col gap-7">
              <SessionCard
                profile={profile}
                formatDateTime={formatDateTime}
                onSignOut={handleSignOut}
              />
              <WorkspaceAccessCard
                profile={profile}
                currentSlug={tenantSlug}
                onSwitch={(slug) => {
                  setTenantSlug(slug);
                  router.push("/");
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ProfileCard({
  profile,
  onSaved,
}: {
  profile: AccountProfile;
  onSaved: (profile: AccountProfile) => Promise<void>;
}) {
  const [name, setName] = useState(profile.name);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl ?? "");
  const [jobTitle, setJobTitle] = useState(profile.jobTitle ?? "");
  const [department, setDepartment] = useState(profile.department ?? "");
  const [preferredLocale, setPreferredLocale] = useState(
    profile.preferredLocale ?? "__org__",
  );
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const localeOptions = [
    { value: "__org__", label: t("org.localization.followOrg") },
    ...LOCALE_CHOICES,
  ];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const updated = await updateAccountProfile(profile.workspace.slug, {
        name: name.trim(),
        avatarUrl: avatarUrl || null,
        jobTitle: jobTitle.trim() || null,
        department: department.trim() || null,
        preferredLocale:
          preferredLocale === "__org__" ? null : preferredLocale,
      });
      await onSaved(updated);
      toast.success(t("account.profile.updated"));
    } catch {
      setError(t("account.profile.failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={CRM_FORM_SECTION_CLASS}>
      <div className="mb-6 flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
          <UserRoundIcon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            {t("account.profile.title")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("account.profile.subtitle")}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <AvatarUploadField
          value={avatarUrl}
          name={name}
          onChange={setAvatarUrl}
        />

        <div className="grid gap-5 md:grid-cols-2">
          <Field>
            <FieldLabel className="text-sm font-medium text-slate-700">
              {t("account.profile.fullName")} *
            </FieldLabel>
            <Input
              name="name"
              value={name}
              onValueChange={setName}
              autoComplete="name"
              required
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field>
            <FieldLabel className="text-sm font-medium text-slate-700">
              {t("account.profile.email")}
            </FieldLabel>
            <Input
              name="email"
              type="email"
              value={profile.email}
              readOnly
              className={`${CRM_FORM_INPUT_CLASS} bg-slate-50 text-slate-500`}
            />
            <p className="mt-1 text-xs text-slate-500">
              {t("account.profile.emailHint")}
            </p>
          </Field>

          <Field>
            <FieldLabel className="text-sm font-medium text-slate-700">
              {t("account.profile.jobTitle")}
            </FieldLabel>
            <Input
              name="jobTitle"
              value={jobTitle}
              onValueChange={setJobTitle}
              placeholder={t("account.profile.jobTitlePlaceholder")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field>
            <FieldLabel className="text-sm font-medium text-slate-700">
              {t("account.profile.department")}
            </FieldLabel>
            <Input
              name="department"
              value={department}
              onValueChange={setDepartment}
              placeholder={t("account.profile.departmentPlaceholder")}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>

          <Field>
            <FieldLabel className="text-sm font-medium text-slate-700">
              {t("account.profile.language")}
            </FieldLabel>
            <Select
              items={localeOptions}
              value={preferredLocale}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  setPreferredLocale(next);
                }
              }}
            >
              <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
                {localeOptions.map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className={CRM_FORM_SELECT_ITEM_CLASS}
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
          </Field>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={saving || !name.trim()}
            className="inline-flex h-10 items-center rounded-lg bg-blue-700 px-5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {saving ? t("account.profile.saving") : t("account.profile.save")}
          </Button>
        </div>
      </form>
    </section>
  );
}

function SecurityCard({ tenantSlug }: { tenantSlug: string }) {
  const { t } = useI18n();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError(t("account.password.tooShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("account.password.mismatch"));
      return;
    }

    setSaving(true);
    try {
      await changeAccountPassword(tenantSlug, {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(t("account.password.updated"));
    } catch {
      setError(t("account.password.failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={CRM_FORM_SECTION_CLASS}>
      <div className="mb-6 flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
          <KeyRoundIcon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            {t("account.password.title")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("account.password.subtitle")}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Field>
          <FieldLabel className="text-sm font-medium text-slate-700">
            {t("account.password.current")}
          </FieldLabel>
          <Input
            name="currentPassword"
            type="password"
            value={currentPassword}
            onValueChange={setCurrentPassword}
            autoComplete="current-password"
            required
            className={CRM_FORM_INPUT_CLASS}
          />
        </Field>

        <div className="grid gap-5 md:grid-cols-2">
          <Field>
            <FieldLabel className="text-sm font-medium text-slate-700">
              {t("account.password.new")}
            </FieldLabel>
            <Input
              name="newPassword"
              type="password"
              value={newPassword}
              onValueChange={setNewPassword}
              autoComplete="new-password"
              required
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>
          <Field>
            <FieldLabel className="text-sm font-medium text-slate-700">
              {t("account.password.confirm")}
            </FieldLabel>
            <Input
              name="confirmPassword"
              type="password"
              value={confirmPassword}
              onValueChange={setConfirmPassword}
              autoComplete="new-password"
              required
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}

        <p className="text-xs text-slate-500">
          {t("account.password.note")}
        </p>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={
              saving ||
              !currentPassword ||
              !newPassword ||
              !confirmPassword
            }
            className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {saving
              ? t("account.password.updating")
              : t("account.password.update")}
          </Button>
        </div>
      </form>
    </section>
  );
}

function SessionCard({
  profile,
  formatDateTime,
  onSignOut,
}: {
  profile: AccountProfile;
  formatDateTime: (value: string | Date) => string;
  onSignOut: () => Promise<void>;
}) {
  const { t } = useI18n();
  const session = profile.session;

  return (
    <section className={CRM_FORM_SECTION_CLASS}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <LaptopIcon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              {t("account.session.title")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {t("account.session.subtitle")}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {t("account.session.active")}
        </span>
      </div>

      {session ? (
        <dl className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-sm">
          <div className="flex items-start justify-between gap-3">
            <dt className="text-slate-500">{t("account.session.device")}</dt>
            <dd className="text-right font-medium text-slate-900">
              {session.deviceLabel ?? "—"}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="text-slate-500">{t("account.session.ip")}</dt>
            <dd className="font-mono text-xs text-slate-700">
              {session.ipAddress ?? "—"}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="text-slate-500">
              {t("account.session.signedIn")}
            </dt>
            <dd className="text-right text-xs text-slate-700">
              {formatDateTime(session.createdAt)}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="text-slate-500">
              {t("account.session.lastActive")}
            </dt>
            <dd className="text-right text-xs text-slate-700">
              {formatDateTime(session.lastSeenAt)}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="rounded-lg border border-dashed border-slate-300 px-4 py-5 text-sm text-slate-500">
          {t("account.session.none")}
        </p>
      )}

      <div className="mt-5 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-xs leading-5 text-blue-800">
        <ShieldCheckIcon
          className="mt-0.5 h-4 w-4 shrink-0"
          aria-hidden="true"
        />
        <span>{t("account.session.policy")}</span>
      </div>

      <div className="mt-5 flex justify-end">
        <Button
          onClick={() => void onSignOut()}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <LogOutIcon className="h-4 w-4" aria-hidden="true" />
          {t("account.session.signOut")}
        </Button>
      </div>
    </section>
  );
}

function WorkspaceAccessCard({
  profile,
  currentSlug,
  onSwitch,
}: {
  profile: AccountProfile;
  currentSlug: string;
  onSwitch: (slug: string) => void;
}) {
  const { t } = useI18n();

  return (
    <section className={CRM_FORM_SECTION_CLASS}>
      <div className="mb-5 flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <MapPinIcon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            {t("account.workspaces.title")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("account.workspaces.subtitle")}
          </p>
        </div>
      </div>

      <ul className="space-y-2">
        {profile.workspaces.map((workspace) => {
          const isCurrent = workspace.slug === currentSlug;
          return (
            <li
              key={workspace.id}
              className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-3 ${
                isCurrent
                  ? "border-blue-200 bg-blue-50/60"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  {workspace.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {workspace.roleName}
                </p>
              </div>
              {isCurrent ? (
                <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                  {t("account.workspaces.current")}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onSwitch(workspace.slug)}
                  className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("account.workspaces.switch")}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
