"use client";

import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { toast } from "@ui-sdk/react/toast";
import {
  AlertCircleIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/crm/brand-mark";
import { LanguageSwitcher } from "@/components/crm/language-switcher";
import { LegalFooterLinks } from "@/features/legal/components/legal-footer-links";
import { ApiError } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = "^(?=.*[A-Za-z])(?=.*\\d).{8,128}$";
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

const INPUT_CLASS =
  "auth-validated-input h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:opacity-60";

function detectBrowserTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

export function SignUpView({ initialEmail = "" }: { initialEmail?: string }) {
  const router = useRouter();
  const { authStatus, signUp, sessionUser, releaseLoaded, releaseStatus } =
    useTenant();
  const { locale, t } = useI18n();
  const isVi = locale === "vi";

  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [touched, setTouched] = useState({
    name: false,
    workspaceName: false,
    email: false,
    password: false,
    consent: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [emailServerError, setEmailServerError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const isPreLaunchLocked = Boolean(
    releaseLoaded && releaseStatus && !releaseStatus.isReleased,
  );

  useEffect(() => {
    if (authStatus === "authenticated" && sessionUser) {
      router.replace(
        sessionUser.onboardingCompletedAt ? "/" : "/onboarding",
      );
    }
  }, [authStatus, router, sessionUser]);

  const nameInvalid = touched.name && name.trim().length === 0;
  const workspaceInvalid =
    touched.workspaceName && workspaceName.trim().length === 0;
  const emailFormatInvalid =
    touched.email && !EMAIL_PATTERN.test(email.trim());
  const emailInvalid = Boolean(emailServerError) || emailFormatInvalid;
  const passwordInvalid = touched.password && !PASSWORD_REGEX.test(password);
  const consentInvalid = touched.consent && !consentAccepted;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setEmailServerError(null);

    const trimmedName = name.trim();
    const trimmedWorkspace = workspaceName.trim();
    const trimmedEmail = email.trim();

    const nextInvalid = {
      name: trimmedName.length === 0,
      workspaceName: trimmedWorkspace.length === 0,
      email: !EMAIL_PATTERN.test(trimmedEmail),
      password: !PASSWORD_REGEX.test(password),
      consent: !consentAccepted,
    };

    if (Object.values(nextInvalid).some(Boolean)) {
      setTouched({
        name: true,
        workspaceName: true,
        email: true,
        password: true,
        consent: true,
      });
      const form = event.currentTarget;
      const target = nextInvalid.name
        ? form.querySelector<HTMLElement>('input[name="name"]')
        : nextInvalid.workspaceName
          ? form.querySelector<HTMLElement>('input[name="workspaceName"]')
          : nextInvalid.email
            ? form.querySelector<HTMLElement>('input[name="email"]')
            : nextInvalid.password
              ? form.querySelector<HTMLElement>('input[name="new-password"]')
              : form.querySelector<HTMLElement>('[data-slot="checkbox"]');
      target?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp({
        name: trimmedName,
        workspaceName: trimmedWorkspace,
        email: trimmedEmail,
        password,
        locale,
        timezone: detectBrowserTimezone(),
      });
      toast.success(`${t("auth.signUp.welcome")}, ${result.user.name}`);
      router.replace("/onboarding");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setEmailServerError(t("auth.signUp.emailTaken"));
        formRef.current
          ?.querySelector<HTMLElement>('input[name="email"]')
          ?.focus();
      } else if (err instanceof Error && err.message.trim()) {
        setError(err.message);
      } else {
        setError(t("auth.signUp.failed"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (authStatus === "authenticated") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] text-sm text-slate-500">
        {t("auth.redirecting")}
      </div>
    );
  }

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
            {t("auth.signUp.title")}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            {t("auth.signUp.subtitle")}
          </p>

          {isPreLaunchLocked ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
              <AlertCircleIcon
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{t("auth.signUp.preLaunchNotice")}</span>
            </div>
          ) : null}

          <form
            ref={formRef}
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 space-y-4"
          >
            <Field name="name" invalid={nameInvalid ? true : undefined}>
              <FieldLabel className="text-sm font-medium text-slate-700">
                {t("auth.signUp.fullName")}
              </FieldLabel>
              <Input
                name="name"
                type="text"
                value={name}
                onValueChange={setName}
                onBlur={() => {
                  if (name.length > 0) {
                    setTouched((prev) => ({ ...prev, name: true }));
                  }
                }}
                autoComplete="name"
                enterKeyHint="next"
                maxLength={120}
                placeholder={t("auth.signUp.fullNamePlaceholder")}
                required
                disabled={submitting || isPreLaunchLocked}
                className={INPUT_CLASS}
              />
              {nameInvalid ? (
                <FieldError
                  match
                  className="mt-1 flex items-start gap-1.5 text-xs text-red-700"
                >
                  <AlertCircleIcon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("auth.signUp.errorName")}</span>
                </FieldError>
              ) : null}
            </Field>

            <Field
              name="workspaceName"
              invalid={workspaceInvalid ? true : undefined}
            >
              <FieldLabel className="text-sm font-medium text-slate-700">
                {t("auth.signUp.workspaceName")}
              </FieldLabel>
              <Input
                name="workspaceName"
                type="text"
                value={workspaceName}
                onValueChange={setWorkspaceName}
                onBlur={() => {
                  if (workspaceName.length > 0) {
                    setTouched((prev) => ({ ...prev, workspaceName: true }));
                  }
                }}
                autoComplete="organization"
                enterKeyHint="next"
                maxLength={120}
                placeholder={t("auth.signUp.workspaceNamePlaceholder")}
                required
                disabled={submitting || isPreLaunchLocked}
                className={INPUT_CLASS}
              />
              {workspaceInvalid ? (
                <FieldError
                  match
                  className="mt-1 flex items-start gap-1.5 text-xs text-red-700"
                >
                  <AlertCircleIcon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("auth.signUp.errorWorkspace")}</span>
                </FieldError>
              ) : null}
            </Field>

            <Field name="email" invalid={emailInvalid ? true : undefined}>
              <FieldLabel className="text-sm font-medium text-slate-700">
                {t("auth.email")}
              </FieldLabel>
              <FieldDescription className="text-xs text-slate-500">
                {t("auth.signUp.emailHint")}
              </FieldDescription>
              <Input
                name="email"
                type="email"
                value={email}
                onValueChange={(next) => {
                  setEmail(next);
                  if (emailServerError) setEmailServerError(null);
                }}
                onBlur={() => {
                  if (email.length > 0) {
                    setTouched((prev) => ({ ...prev, email: true }));
                  }
                }}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                maxLength={254}
                placeholder={t("auth.emailPlaceholder")}
                required
                disabled={submitting || isPreLaunchLocked}
                className={INPUT_CLASS}
              />
              {emailInvalid ? (
                <FieldError
                  match
                  className="mt-1 flex items-start gap-1.5 text-xs text-red-700"
                >
                  <AlertCircleIcon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{emailServerError ?? t("auth.signUp.errorEmail")}</span>
                </FieldError>
              ) : null}
            </Field>

            <Field
              name="new-password"
              invalid={passwordInvalid ? true : undefined}
            >
              <FieldLabel className="text-sm font-medium text-slate-700">
                {t("auth.password")}
              </FieldLabel>
              <FieldDescription className="text-xs text-slate-500">
                {t("auth.signUp.passwordHint")}
              </FieldDescription>
              <div className="relative">
                <Input
                  name="new-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onValueChange={setPassword}
                  onBlur={() => {
                    if (password.length > 0) {
                      setTouched((prev) => ({ ...prev, password: true }));
                    }
                  }}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  minLength={8}
                  maxLength={128}
                  pattern={PASSWORD_PATTERN}
                  placeholder={t("auth.signUp.passwordPlaceholder")}
                  required
                  disabled={submitting || isPreLaunchLocked}
                  className={`${INPUT_CLASS} pr-11`}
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
              {passwordInvalid ? (
                <FieldError
                  match
                  className="mt-1 flex items-start gap-1.5 text-xs text-red-700"
                >
                  <AlertCircleIcon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("auth.signUp.errorPassword")}</span>
                </FieldError>
              ) : null}
            </Field>

            <Field name="terms" invalid={consentInvalid ? true : undefined}>
              <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-5 text-slate-600">
                <Checkbox
                  name="terms"
                  checked={consentAccepted}
                  onCheckedChange={(checked) => {
                    setConsentAccepted(checked === true);
                    setTouched((prev) => ({ ...prev, consent: true }));
                  }}
                  disabled={submitting || isPreLaunchLocked}
                  required
                  className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                >
                  <CheckboxIndicator>
                    <CheckIcon className="h-3 w-3" aria-hidden="true" />
                  </CheckboxIndicator>
                </Checkbox>
                <span>
                  {isVi ? (
                    <>
                      Tôi đồng ý với{" "}
                      <Link
                        href="/legal/terms"
                        target="_blank"
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Điều khoản sử dụng
                      </Link>{" "}
                      và{" "}
                      <Link
                        href="/legal/privacy"
                        target="_blank"
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Chính sách bảo vệ dữ liệu cá nhân
                      </Link>
                      .
                    </>
                  ) : (
                    <>
                      I agree to the{" "}
                      <Link
                        href="/legal/terms"
                        target="_blank"
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/legal/privacy"
                        target="_blank"
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </>
                  )}
                </span>
              </label>
              {consentInvalid ? (
                <FieldError
                  match
                  className="mt-1 flex items-start gap-1.5 text-xs text-red-700"
                >
                  <AlertCircleIcon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("auth.signUp.errorConsent")}</span>
                </FieldError>
              ) : null}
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
              disabled={submitting || isPreLaunchLocked}
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting
                ? t("auth.signUp.submitting")
                : t("auth.signUp.submit")}
            </Button>
          </form>

          <p className="mt-6 text-sm text-slate-600">
            {t("auth.signUp.alreadyHaveAccount")}{" "}
            <Link
              href={
                email.trim()
                  ? `/signin?email=${encodeURIComponent(email.trim())}`
                  : "/signin"
              }
              className="font-medium text-blue-700 hover:underline"
            >
              {t("auth.signUp.signInLink")}
            </Link>
          </p>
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
