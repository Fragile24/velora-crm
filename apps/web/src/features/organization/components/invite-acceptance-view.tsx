"use client";

import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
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
  CheckCircle2Icon,
  CheckIcon,
  ChevronDownIcon,
  LockKeyholeIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/crm/brand-mark";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import {
  acceptPublicInvitation,
  fetchPublicInvitation,
} from "../organization.api";
import { getSystemRoleLabel } from "../organization.i18n";
import type { PublicInvitationPreview } from "../organization.types";

const LOCALE_NAME_VI: Record<string, string> = {
  en: "Tiếng Anh",
  vi: "Tiếng Việt",
};

export function InviteAcceptanceView({ token }: { token: string }) {
  const router = useRouter();
  const { locale, t, tr, formatDateTime } = useI18n();
  const { authStatus, signOut, refreshWorkspace, setTenantSlug } = useTenant();
  const isVi = locale === "vi";

  const localeOptions = useMemo(
    () => [
      {
        value: "__org__",
        label: tr("Follow organization default", "Theo mặc định của tổ chức"),
      },
      ...SUPPORTED_LOCALES.map((item) => ({
        value: item.code,
        label:
          locale === "vi"
            ? item.code === "vi"
              ? item.nativeName
              : `${item.nativeName} (${LOCALE_NAME_VI[item.code] ?? item.name})`
            : `${item.nativeName} (${item.name})`,
      })),
    ],
    [locale, tr],
  );

  const [invite, setInvite] = useState<PublicInvitationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [preferredLocale, setPreferredLocale] = useState("__org__");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicInvitation(token)
      .then((data) => {
        if (!active) return;
        setInvite(data);
        if (data.existingUserName) {
          setName(data.existingUserName);
        } else {
          const derived = data.email
            .split("@")[0]
            .replace(/[._-]+/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase());
          setName(derived);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "__invalid_invite_link__",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleAccept = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    const isSignedInMatch = Boolean(invite?.signedInMatchesEmail);
    const needsPassword =
      !isSignedInMatch && !invite?.existingUserHasPassword;
    if (needsPassword) {
      if (password.length < 8) {
        setSubmitError(
          isVi
            ? "Mật khẩu phải có ít nhất 8 ký tự."
            : "Password must be at least 8 characters.",
        );
        return;
      }
      if (password !== confirmPassword) {
        setSubmitError(
          isVi ? "Mật khẩu xác nhận không khớp." : "Passwords do not match.",
        );
        return;
      }
    }

    if (!consentAccepted) {
      setSubmitError(
        isVi
          ? "Vui lòng xác nhận đồng ý với Điều khoản sử dụng và Chính sách bảo vệ dữ liệu cá nhân."
          : "Please confirm that you agree to the Terms of Service and Privacy Policy.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await acceptPublicInvitation(token, {
        ...(isSignedInMatch ? {} : { name: name.trim() }),
        ...(needsPassword ? { password } : {}),
        ...(invite?.requiresSignIn
          ? {}
          : {
              preferredLocale:
                preferredLocale === "__org__" ? null : preferredLocale,
            }),
      });
      if (isSignedInMatch) {
        toast.success(
          isVi
            ? `Đã tham gia ${result.tenantName}!`
            : `Joined ${result.tenantName}!`,
        );
        setTenantSlug(result.tenantSlug);
        await refreshWorkspace(result.tenantSlug);
        router.push("/");
      } else {
        toast.success(
          isVi
            ? `Chào mừng đến với ${result.tenantName}! Đăng nhập để tiếp tục.`
            : `Welcome to ${result.tenantName}! Sign in to continue.`,
        );
        const params = new URLSearchParams({
          email: result.email,
          notice: "invited",
          tenant: result.tenantSlug,
          redirect: "/",
        });
        router.push(`/signin?${params.toString()}`);
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : isVi
            ? "Không thể chấp nhận lời mời."
            : "Could not accept invitation",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
          <BrandMark className="h-8 w-8" />
          <span>Velora CRM</span>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-600">{t("common.loading")}</p>
        ) : loadError || !invite ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {loadError === "__invalid_invite_link__"
                  ? isVi
                    ? "Liên kết lời mời không hợp lệ."
                    : "Invalid invitation link"
                  : (loadError ??
                    tr("Invitation not found.", "Không tìm thấy lời mời."))}
              </span>
            </div>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t("invite.backToWorkspace")}
            </Link>
          </div>
        ) : invite.effectiveStatus !== "PENDING" ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
              {invite.effectiveStatus === "ACCEPTED" ? (
                <CheckCircle2Icon className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              ) : (
                <AlertCircleIcon className="h-5 w-5 text-amber-600" aria-hidden="true" />
              )}
              <span>
                {invite.effectiveStatus === "ACCEPTED"
                  ? t("invite.acceptedTitle")
                  : invite.effectiveStatus === "REVOKED"
                    ? t("invite.revokedTitle")
                    : t("invite.expiredTitle")}
              </span>
            </div>
            <p className="text-sm text-slate-600">
              {isVi ? (
                <>
                  Lời mời dành cho <strong>{invite.email}</strong> tham gia{" "}
                  <strong>{invite.organization.name}</strong> không còn hiệu lực
                  chờ phản hồi.
                </>
              ) : (
                <>
                  This invitation for <strong>{invite.email}</strong> to join{" "}
                  <strong>{invite.organization.name}</strong> is no longer
                  pending.
                </>
              )}
            </p>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
            >
              {t("invite.backToWorkspace")}
            </Link>
          </div>
        ) : (
          <div className="mt-6">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {invite.organization.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t("invite.subtitle")}</p>

            <dl className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">
                  {tr("Invited Email", "Email được mời")}
                </dt>
                <dd className="font-medium text-slate-900">{invite.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">
                  {tr("Assigned Role", "Vai trò được gán")}
                </dt>
                <dd className="inline-flex items-center gap-1 rounded bg-blue-100 px-2 py-0.5 font-semibold text-blue-800">
                  <ShieldCheckIcon className="h-3 w-3" aria-hidden="true" />
                  {getSystemRoleLabel({ name: invite.roleName }, locale)}
                </dd>
              </div>
              {invite.invitedBy ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">
                    {tr("Invited By", "Người mời")}
                  </dt>
                  <dd className="font-medium text-slate-800">
                    {invite.invitedBy.name}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">{tr("Expires", "Hết hạn")}</dt>
                <dd className="text-slate-700">
                  {formatDateTime(invite.expiresAt)}
                </dd>
              </div>
            </dl>

            {invite.message ? (
              <blockquote className="mt-4 rounded-lg border-l-2 border-blue-600 bg-blue-50/50 px-3.5 py-2.5 text-xs text-slate-700">
                “{invite.message}”
              </blockquote>
            ) : null}

            {invite.requiresSignIn && !invite.signedInMatchesEmail ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-xs leading-5 text-blue-900">
                  <LockKeyholeIcon
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {tr(
                      `An account already exists for ${invite.email}. Sign in with that account first, then return to this link to accept the invitation.`,
                      `Tài khoản cho ${invite.email} đã tồn tại. Vui lòng đăng nhập bằng tài khoản đó trước, rồi quay lại liên kết này để chấp nhận lời mời.`,
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (authStatus === "authenticated") {
                      await signOut();
                    }
                    const params = new URLSearchParams({
                      email: invite.email,
                      redirect: `/invite/${token}`,
                    });
                    router.push(`/signin?${params.toString()}`);
                  }}
                  className="flex h-10 w-full items-center justify-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
                >
                  {tr("Sign in to continue", "Đăng nhập để tiếp tục")}
                </button>
              </div>
            ) : (
            <form onSubmit={handleAccept} className="mt-5 space-y-4">
              {!invite.signedInMatchesEmail ? (
                <Field>
                  <FieldLabel className="text-xs font-medium text-slate-700">
                    {tr("Full Name *", "Họ và tên *")}
                  </FieldLabel>
                  <Input
                    name="fullName"
                    value={name}
                    onValueChange={setName}
                    autoComplete="name"
                    required
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                  <FieldDescription className="text-xs text-slate-500">
                    {tr(
                      "Displayed to teammates in the organization directory and record assignments.",
                      "Hiển thị với đồng đội trong danh bạ tổ chức và khi phân công bản ghi.",
                    )}
                  </FieldDescription>
                </Field>
              ) : null}

              {!invite.signedInMatchesEmail && !invite.existingUserHasPassword ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel className="text-xs font-medium text-slate-700">
                      {tr("Create Password *", "Tạo mật khẩu *")}
                    </FieldLabel>
                    <Input
                      name="password"
                      type="password"
                      value={password}
                      onValueChange={setPassword}
                      autoComplete="new-password"
                      placeholder={tr("At least 8 characters", "Ít nhất 8 ký tự")}
                      required
                      className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    />
                  </Field>
                  <Field>
                    <FieldLabel className="text-xs font-medium text-slate-700">
                      {tr("Confirm Password *", "Xác nhận mật khẩu *")}
                    </FieldLabel>
                    <Input
                      name="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onValueChange={setConfirmPassword}
                      autoComplete="new-password"
                      placeholder={tr("Repeat your password", "Nhập lại mật khẩu")}
                      required
                      className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    />
                  </Field>
                </div>
              ) : invite.signedInMatchesEmail ? (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900">
                  <CheckCircle2Icon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {tr(
                      `Signed in as ${invite.email}. Confirm below to join ${invite.organization.name}.`,
                      `Đã đăng nhập bằng ${invite.email}. Xác nhận bên dưới để tham gia ${invite.organization.name}.`,
                    )}
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
                  <LockKeyholeIcon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {tr(
                      "This email already has a password. Sign in with your existing password after accepting.",
                      "Email này đã có mật khẩu. Hãy đăng nhập bằng mật khẩu hiện tại sau khi chấp nhận lời mời.",
                    )}
                  </span>
                </div>
              )}

              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  {tr("Preferred Language", "Ngôn ngữ ưa thích")}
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
                  <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                    {localeOptions.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                      >
                        {item.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-5 text-slate-600">
                <Checkbox
                  checked={consentAccepted}
                  onCheckedChange={(checked) =>
                    setConsentAccepted(checked === true)
                  }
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
                      và đồng ý cho phép xử lý dữ liệu cá nhân theo{" "}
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
                      and consent to personal data processing as described in the{" "}
                      <Link
                        href="/legal/privacy"
                        target="_blank"
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Privacy &amp; Personal Data Protection Policy
                      </Link>
                      .
                    </>
                  )}
                </span>
              </label>

              {submitError ? (
                <p role="alert" className="text-sm text-red-600">
                  {submitError}
                </p>
              ) : null}

              <Button
                type="submit"
                disabled={submitting || !consentAccepted}
                className="flex h-10 w-full items-center justify-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting ? t("invite.joining") : t("invite.acceptCta")}
              </Button>
            </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
