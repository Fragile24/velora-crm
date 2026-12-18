"use client";

import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { toast } from "@ui-sdk/react/toast";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  fetchOAuthProviders,
  getOAuthStartUrl,
} from "@/features/auth/auth.api";
import type {
  OAuthProvider,
  OAuthProviderAvailability,
} from "@/features/auth/auth.types";
import { BrandMark } from "@/components/crm/brand-mark";
import { LanguageSwitcher } from "@/components/crm/language-switcher";
import { LegalFooterLinks } from "@/features/legal/components/legal-footer-links";
import { ApiError } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TranslationKey } from "@/lib/i18n/messages";
import { useTenant } from "@/lib/tenant-context";

const DEMO_EMAIL = "maya.lin@velora.io";
const DEMO_PASSWORD = "Velora123!";

const OAUTH_ERROR_KEYS: Record<string, TranslationKey> = {
  oauth_not_configured: "auth.oauth.notConfigured",
  oauth_denied: "auth.oauth.denied",
  oauth_state_invalid: "auth.oauth.expired",
  oauth_email_unverified: "auth.oauth.emailUnverified",
  oauth_no_account: "auth.oauth.noAccount",
  oauth_no_workspace: "auth.oauth.noWorkspace",
  oauth_unavailable: "auth.oauth.unavailable",
  oauth_failed: "auth.oauth.failed",
};

export function SignInView({
  initialEmail = "",
  reason,
  notice,
  error: oauthError,
  redirectPath,
  tenantTarget,
}: {
  initialEmail?: string;
  reason?: string;
  notice?: string;
  error?: string;
  redirectPath?: string;
  tenantTarget?: string;
}) {
  const router = useRouter();
  const { authStatus, signIn, signOut, tenantSlug, sessionUser, tenants } =
    useTenant();
  const safeRedirect =
    redirectPath && redirectPath.startsWith("/") && !redirectPath.startsWith("//")
      ? redirectPath
      : null;
  const { t, tr } = useI18n();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [oauthProviders, setOauthProviders] =
    useState<OAuthProviderAvailability | null>(null);
  const [oauthPending, setOauthPending] = useState<OAuthProvider | null>(null);

  useEffect(() => {
    if (authStatus === "authenticated" && sessionUser) {
      if (safeRedirect) return;
      if (
        (sessionUser.isPlatformAdmin || sessionUser.isBillingReviewer) &&
        tenants.length === 0
      ) {
        router.replace("/platform-admin");
        return;
      }
      router.replace(
        sessionUser.onboardingCompletedAt ? "/" : "/onboarding",
      );
    }
  }, [authStatus, router, safeRedirect, sessionUser, tenants.length]);

  useEffect(() => {
    let active = true;
    fetchOAuthProviders()
      .then((providers) => {
        if (active) setOauthProviders(providers);
      })
      .catch(() => {
        if (active) {
          setOauthProviders({ google: false, microsoft: false });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const startOAuth = (provider: OAuthProvider) => {
    setOauthPending(provider);
    window.location.assign(
      getOAuthStartUrl(provider, tenantSlug || undefined),
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await signIn(
        email.trim(),
        password,
        tenantTarget || undefined,
      );
      if (result.replacedExistingSession) {
        toast.info(t("auth.replacedSession"));
      } else {
        toast.success(`${t("auth.welcomeBack")}, ${result.user.name}`);
      }
      if (safeRedirect) {
        router.replace(safeRedirect);
      } else if (
        (result.user.isPlatformAdmin || result.user.isBillingReviewer) &&
        result.workspaces.length === 0
      ) {
        router.replace("/platform-admin");
      } else {
        router.replace(
          result.user.onboardingCompletedAt ? "/" : "/onboarding",
        );
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError(t("auth.invalidCredentials"));
      } else if (
        err instanceof ApiError &&
        (err.status === 403 || err.status === 503) &&
        err.message.trim()
      ) {
        setError(err.message);
      } else {
        setError(t("auth.signInFailed"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (authStatus === "authenticated" && safeRedirect) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] px-4">
        <div className="w-full max-w-sm rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6 text-sm text-[var(--text-secondary)]">
          <p>
            {t("header.signedInAs")}:{" "}
            <strong className="text-[var(--text-primary)]">
              {sessionUser?.email}
            </strong>
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
          >
            {tr(
              "Sign out and use another account",
              "Đăng xuất và dùng tài khoản khác",
            )}
          </button>
        </div>
      </div>
    );
  }

  if (authStatus === "authenticated") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] text-sm text-slate-500">
        {t("auth.redirecting")}
      </div>
    );
  }

  const oauthAvailable = Boolean(
    oauthProviders?.google || oauthProviders?.microsoft,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)]">
      <header className="flex items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-8 w-8" />
          <span className="text-sm font-semibold text-slate-900">
            Velora CRM
          </span>
        </div>
        <LanguageSwitcher compact />
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {t("auth.title")}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            {t("auth.subtitle")}
          </p>

          {reason === "session-ended" ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
              <AlertCircleIcon
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{t("auth.sessionEnded")}</span>
            </div>
          ) : null}

          {notice === "invited" ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
              <CheckCircle2Icon
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{t("auth.invitationReady")}</span>
            </div>
          ) : null}

          {oauthError ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
              <AlertCircleIcon
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                {OAUTH_ERROR_KEYS[oauthError]
                  ? t(OAUTH_ERROR_KEYS[oauthError])
                  : t("auth.oauth.failed")}
              </span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Field>
              <FieldLabel className="text-sm font-medium text-slate-700">
                {t("auth.email")}
              </FieldLabel>
              <Input
                name="email"
                type="email"
                value={email}
                onValueChange={setEmail}
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={t("auth.emailPlaceholder")}
                required
                disabled={submitting}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:opacity-60"
              />
            </Field>

            <Field>
              <FieldLabel className="text-sm font-medium text-slate-700">
                {t("auth.password")}
              </FieldLabel>
              <div className="relative">
                <Input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onValueChange={setPassword}
                  autoComplete="current-password"
                  placeholder={t("auth.passwordPlaceholder")}
                  required
                  disabled={submitting}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword
                      ? t("auth.hidePassword")
                      : t("auth.showPassword")
                  }
                  className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  {showPassword ? (
                    <EyeOffIcon className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <EyeIcon className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </Field>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              >
                <AlertCircleIcon
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={submitting || !email.trim() || !password}
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? t("auth.signingIn") : t("auth.signIn")}
            </Button>
          </form>

          {oauthAvailable ? (
            <div className="mt-6">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center"
                >
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-[var(--surface-canvas)] px-3 text-xs text-slate-500">
                    {t("auth.orContinueWith")}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {oauthProviders?.google ? (
                  <OAuthButton
                    provider="google"
                    label={t("auth.signInWithGoogle")}
                    icon={<GoogleMark />}
                    disabled={submitting || oauthPending !== null}
                    pending={oauthPending === "google"}
                    onClick={() => startOAuth("google")}
                  />
                ) : null}
                {oauthProviders?.microsoft ? (
                  <OAuthButton
                    provider="microsoft"
                    label={t("auth.signInWithMicrosoft")}
                    icon={<MicrosoftMark />}
                    disabled={submitting || oauthPending !== null}
                    pending={oauthPending === "microsoft"}
                    onClick={() => startOAuth("microsoft")}
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          <p className="mt-6 text-sm text-slate-600">
            {t("auth.noAccountPrompt")}{" "}
            <Link
              href={
                email.trim()
                  ? `/signup?email=${encodeURIComponent(email.trim())}`
                  : "/signup"
              }
              className="font-medium text-blue-700 hover:underline"
            >
              {t("auth.createAccountLink")}
            </Link>
          </p>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            {t("auth.oneDeviceBody")}
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            {t("auth.needAccess")}
          </p>

          {process.env.NODE_ENV !== "production" ? (
            <div className="mt-6 rounded-lg border border-dashed border-slate-300 px-3.5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                    <KeyRoundIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("auth.demoTitle")}
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    {DEMO_EMAIL}
                  </p>
                  <p className="font-mono text-xs text-slate-500">
                    {DEMO_PASSWORD}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_EMAIL);
                    setPassword(DEMO_PASSWORD);
                    setError(null);
                  }}
                  className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("auth.fillDemo")}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <footer className="border-t border-[var(--border-subtle)] px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <LegalFooterLinks showEntityLine />
        </div>
      </footer>
    </div>
  );
}

function OAuthButton({
  provider,
  label,
  icon,
  disabled,
  pending,
  onClick,
}: {
  provider: OAuthProvider;
  label: string;
  icon: ReactNode;
  disabled: boolean;
  pending: boolean;
  onClick: () => void;
}) {
  const { t } = useI18n();

  return (
    <button
      type="button"
      data-provider={provider}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {icon}
      <span>{pending ? t("auth.redirectingProvider") : label}</span>
    </button>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.6 12.227c0-.709-.064-1.39-.182-2.045H12v3.868h5.382a4.6 4.6 0 0 1-1.996 3.018v2.51h3.232c1.891-1.742 2.982-4.305 2.982-7.351Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.964-.895 6.618-2.422l-3.232-2.51c-.895.6-2.04.955-3.386.955-2.605 0-4.81-1.76-5.595-4.123H3.063v2.59A9.996 9.996 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.405 13.9A6.01 6.01 0 0 1 6.09 12c0-.66.114-1.3.315-1.9V7.51H3.063A9.996 9.996 0 0 0 2 12c0 1.614.386 3.14 1.063 4.49l3.342-2.59Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.977c1.468 0 2.786.505 3.823 1.496l2.868-2.868C16.96 2.99 14.695 2 12 2A9.996 9.996 0 0 0 3.063 7.51l3.342 2.59C7.19 7.737 9.395 5.977 12 5.977Z"
      />
    </svg>
  );
}

function MicrosoftMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#F25022" d="M3 3h8v8H3z" />
      <path fill="#7FBA00" d="M13 3h8v8h-8z" />
      <path fill="#00A4EF" d="M3 13h8v8H3z" />
      <path fill="#FFB900" d="M13 13h8v8h-8z" />
    </svg>
  );
}
