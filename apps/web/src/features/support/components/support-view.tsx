"use client";

import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Textarea } from "@ui-sdk/react/textarea";
import { toast } from "@ui-sdk/react/toast";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CopyIcon,
  MailIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/crm/brand-mark";
import { LanguageSwitcher } from "@/components/crm/language-switcher";
import { ThemeToggleButton } from "@/components/crm/theme-toggle";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchSupportContactInfo,
  sendSupportMessage,
} from "../support.api";
import { SUPPORT_EMAIL } from "../support.constants";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SupportView() {
  const { tr, locale } = useI18n();
  const { activeTenant, tenantSlug, authStatus, currentActor, sessionUser } =
    useTenant();
  const isVi = locale === "vi";
  const backHref = authStatus === "authenticated" ? "/" : "/signin";

  const [name, setName] = useState(
    currentActor?.name ?? sessionUser?.name ?? "",
  );
  const [email, setEmail] = useState(
    currentActor?.email ?? sessionUser?.email ?? "",
  );
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [supportEmail, setSupportEmail] = useState(SUPPORT_EMAIL);
  const supportMailto = `mailto:${supportEmail}`;

  useEffect(() => {
    let active = true;
    fetchSupportContactInfo()
      .then((info) => {
        if (active && info.supportEmail) {
          setSupportEmail(info.supportEmail);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      setError(tr("Enter your name.", "Vui lòng nhập tên của bạn."));
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError(
        tr(
          "Enter a valid email address.",
          "Vui lòng nhập địa chỉ email hợp lệ.",
        ),
      );
      return;
    }
    if (!trimmedSubject) {
      setError(tr("Enter a subject.", "Vui lòng nhập tiêu đề."));
      return;
    }
    if (!trimmedMessage) {
      setError(tr("Enter a message.", "Vui lòng nhập nội dung tin nhắn."));
      return;
    }

    setSubmitting(true);
    try {
      const result = await sendSupportMessage({
        name: trimmedName,
        email: trimmedEmail,
        subject: trimmedSubject,
        message: trimmedMessage,
        workspace: activeTenant
          ? `${activeTenant.name} (${activeTenant.slug})`
          : tenantSlug || undefined,
      });
      if (result.supportEmail) {
        setSupportEmail(result.supportEmail);
      }
      setSent(true);
      toast.success(
        tr("Message sent to support.", "Đã gửi tin nhắn đến bộ phận hỗ trợ."),
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not send your message. Try again or email support directly.",
          "Không thể gửi tin nhắn. Vui lòng thử lại hoặc gửi email trực tiếp.",
          locale,
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(supportEmail);
      toast.success(
        tr("Support email copied.", "Đã sao chép email hỗ trợ."),
      );
    } catch {
      toast.error(
        tr(
          "Could not copy the email address.",
          "Không thể sao chép địa chỉ email.",
        ),
      );
    }
  };

  const handleSendAnother = () => {
    setSent(false);
    setSubject("");
    setMessage("");
    setError(null);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link
          href={backHref}
          className="flex min-w-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)] no-underline"
        >
          <BrandMark className="h-8 w-8" />
          <span className="truncate">Velora CRM</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher compact />
          <ThemeToggleButton />
        </div>
      </header>

      <main className="flex flex-1 justify-center px-4 pb-16 pt-4 sm:px-6 sm:pt-8">
        <div className="w-full max-w-2xl">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] no-underline hover:text-[var(--text-primary)]"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {authStatus === "authenticated"
              ? tr("Back to workspace", "Quay lại không gian làm việc")
              : tr("Back to sign in", "Quay lại đăng nhập")}
          </Link>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {tr("Contact support", "Liên hệ hỗ trợ")}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
            {tr(
              "Tell us what you need help with and we will reply by email.",
              "Cho chúng tôi biết bạn cần hỗ trợ điều gì và chúng tôi sẽ phản hồi qua email.",
            )}
          </p>

          <section className="mt-6 rounded-2xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6 shadow-[var(--shadow-card)] sm:p-8">
            {sent ? (
              <div className="space-y-5">
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
                  <CheckCircle2Icon
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium">
                      {tr("Message sent", "Đã gửi tin nhắn")}
                    </p>
                    <p className="mt-0.5 text-xs leading-5">
                      {tr(
                        `We will reply to ${email.trim()}.`,
                        `Chúng tôi sẽ phản hồi tới ${email.trim()}.`,
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={handleSendAnother}
                    className="inline-flex h-9 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)]"
                  >
                    {tr("Send another message", "Gửi tin nhắn khác")}
                  </Button>
                  <Link
                    href={backHref}
                    className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] no-underline hover:bg-[var(--accent-hover)]"
                  >
                    {authStatus === "authenticated"
                      ? tr("Back to workspace", "Quay lại không gian làm việc")
                      : tr("Back to sign in", "Quay lại đăng nhập")}
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel className="text-sm font-medium text-[var(--text-secondary)]">
                      {tr("Your name", "Tên của bạn")}{" "}
                      <span className="text-red-600" aria-hidden="true">
                        *
                      </span>
                    </FieldLabel>
                    <Input
                      name="name"
                      value={name}
                      onValueChange={setName}
                      autoComplete="name"
                      required
                      disabled={submitting}
                      placeholder={tr("Maya Lin", "Nguyễn Minh Anh")}
                      className="h-10 w-full rounded-lg border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] disabled:opacity-60"
                    />
                  </Field>
                  <Field>
                    <FieldLabel className="text-sm font-medium text-[var(--text-secondary)]">
                      {tr("Email address", "Địa chỉ email")}{" "}
                      <span className="text-red-600" aria-hidden="true">
                        *
                      </span>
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
                      required
                      disabled={submitting}
                      placeholder="you@company.com"
                      className="h-10 w-full rounded-lg border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] disabled:opacity-60"
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel className="text-sm font-medium text-[var(--text-secondary)]">
                    {tr("Subject", "Tiêu đề")}{" "}
                    <span className="text-red-600" aria-hidden="true">
                      *
                    </span>
                  </FieldLabel>
                  <Input
                    name="subject"
                    value={subject}
                    onValueChange={setSubject}
                    maxLength={160}
                    required
                    disabled={submitting}
                    placeholder={tr(
                      "How can we help?",
                      "Chúng tôi có thể giúp gì cho bạn?",
                    )}
                    className="h-10 w-full rounded-lg border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] disabled:opacity-60"
                  />
                </Field>

                <Field>
                  <FieldLabel className="text-sm font-medium text-[var(--text-secondary)]">
                    {tr("Message", "Nội dung")}{" "}
                    <span className="text-red-600" aria-hidden="true">
                      *
                    </span>
                  </FieldLabel>
                  <Textarea
                    name="message"
                    rows={6}
                    value={message}
                    onValueChange={setMessage}
                    maxLength={5000}
                    required
                    disabled={submitting}
                    placeholder={tr(
                      "Describe the issue and what you were trying to do.",
                      "Mô tả vấn đề và thao tác bạn đang thực hiện.",
                    )}
                    className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--surface-control)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] disabled:opacity-60"
                  />
                </Field>

                {error ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
                  >
                    {error}
                  </p>
                ) : null}

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-10 items-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                  >
                    {submitting
                      ? tr("Sending…", "Đang gửi…")
                      : tr("Send message", "Gửi tin nhắn")}
                  </Button>
                </div>
              </form>
            )}
          </section>

          <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-[var(--text-secondary)]">
            <MailIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isVi
                ? "Hoặc email trực tiếp cho chúng tôi:"
                : "Or email us directly:"}
            </span>
            <a
              href={supportMailto}
              className="font-medium text-[var(--accent-text)] hover:underline"
            >
              {supportEmail}
            </a>
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
            >
              <CopyIcon className="h-3 w-3" aria-hidden="true" />
              {isVi ? "Sao chép email" : "Copy email"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
