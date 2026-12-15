"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Textarea } from "@ui-sdk/react/textarea";
import { toast } from "@ui-sdk/react/toast";
import { AlertTriangleIcon, MailIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { sendMassEmail } from "../leads.api";
import type { BulkLeadTarget, LeadRecord } from "../leads.types";

const MERGE_TAGS = [
  { tag: "{{firstName}}", en: "First Name", vi: "Tên" },
  { tag: "{{lastName}}", en: "Last Name", vi: "Họ" },
  { tag: "{{company}}", en: "Company", vi: "Công ty" },
  { tag: "{{title}}", en: "Title", vi: "Chức danh" },
];

interface MassEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BulkLeadTarget;
  targetCount: number;
  sampleLeads: LeadRecord[];
  tenantSlug: string;
  onSuccess: () => void;
}

function interpolatePreview(
  text: string,
  fallbacks: { first: string; title: string },
  sample?: LeadRecord,
): string {
  if (!sample) return text;
  return text
    .replaceAll("{{firstName}}", sample.firstName || fallbacks.first)
    .replaceAll("{{lastName}}", sample.lastName)
    .replaceAll("{{company}}", sample.company)
    .replaceAll("{{title}}", sample.title || fallbacks.title);
}

export function MassEmailDialog({
  open,
  onOpenChange,
  target,
  targetCount,
  sampleLeads,
  tenantSlug,
  onSuccess,
}: MassEmailDialogProps) {
  const { tr } = useI18n();
  const [subject, setSubject] = useState(
    tr(
      "Quick follow-up from Velora CRM",
      "Trao đổi nhanh từ Velora CRM",
    ),
  );
  const [body, setBody] = useState(
    tr(
      "Hi {{firstName}},\n\nFollowing up with {{company}} to see if we can schedule a brief intro call this week.\n\nBest regards,\nVelora Team",
      "Xin chào {{firstName}},\n\nMình liên hệ với {{company}} để xem có thể sắp xếp một cuộc gọi giới thiệu ngắn trong tuần này không.\n\nTrân trọng,\nVelora Team",
    ),
  );
  const [error, setError] = useState<string | null>(null);

  const previewFallbacks = {
    first: tr("there", "bạn"),
    title: tr("team", "đội ngũ"),
  };

  const optedOutSampleCount = sampleLeads.filter((l) => l.emailOptOut).length;
  const noEmailSampleCount = sampleLeads.filter(
    (l) => !l.emailOptOut && !l.email,
  ).length;
  const previewLead =
    sampleLeads.find((l) => !l.emailOptOut && l.email) ?? sampleLeads[0];

  const handleSend = async () => {
    setError(null);
    const cleanSubject = subject.replace(/[\r\n]+/g, " ").trim();
    const cleanBody = body.trim();
    if (!cleanSubject || !cleanBody) {
      setError(
        tr(
          "Subject and message body are required.",
          "Vui lòng nhập tiêu đề và nội dung email.",
        ),
      );
      return;
    }
    if (cleanSubject.length > 300) {
      setError(
        tr(
          "Subject must be 300 characters or less.",
          "Tiêu đề email tối đa 300 ký tự.",
        ),
      );
      return;
    }
    if (cleanBody.length > 20_000) {
      setError(
        tr(
          "Message body must be 20,000 characters or less.",
          "Nội dung email tối đa 20.000 ký tự.",
        ),
      );
      return;
    }

    try {
      const result = await sendMassEmail(
        { ...target, subject: cleanSubject, body: cleanBody },
        tenantSlug,
      );
      const skippedTotal =
        result.skippedOptOutCount + result.skippedNoEmailCount;
      toast.success(
        tr(
          `Mass email queued for ${result.recipientCount} lead(s)`,
          `Đã xếp hàng gửi email cho ${result.recipientCount} khách hàng tiềm năng`,
        ),
        {
          description:
            skippedTotal > 0
              ? tr(
                  `Skipped ${result.skippedOptOutCount} opted-out and ${result.skippedNoEmailCount} without email.`,
                  `Bỏ qua ${result.skippedOptOutCount} người từ chối nhận email và ${result.skippedNoEmailCount} người không có email.`,
                )
              : tr(
                  `Subject: ${result.subject}`,
                  `Tiêu đề: ${result.subject}`,
                ),
        },
      );
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Failed to send mass email", "Gửi email hàng loạt thất bại"),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="w-full max-w-2xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <MailIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
              {tr("Mass Email Leads", "Gửi email hàng loạt cho khách hàng tiềm năng")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {tr("Compose an email for", "Soạn email cho")}{" "}
              <strong className="font-semibold text-slate-900">
                {tr(
                  `${targetCount} selected lead(s)`,
                  `${targetCount} khách hàng tiềm năng đã chọn`,
                )}
              </strong>
              .{" "}
              {tr(
                "Leads marked Email Opt Out or missing an email are automatically excluded.",
                "Khách hàng từ chối nhận email hoặc thiếu email sẽ tự động bị loại trừ.",
              )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr(
              "Close mass email dialog",
              "Đóng hộp thoại gửi email hàng loạt",
            )}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        {optedOutSampleCount > 0 || noEmailSampleCount > 0 ? (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>
              {tr(
                `Among visible selected leads: ${optedOutSampleCount} opted out of email and ${noEmailSampleCount} missing an email address will be skipped automatically.`,
                `Trong các khách hàng đang hiển thị: ${optedOutSampleCount} người từ chối nhận email và ${noEmailSampleCount} người thiếu email sẽ tự động bị bỏ qua.`,
              )}
            </span>
          </div>
        ) : null}

        <div className="mt-4 space-y-4">
          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Subject", "Tiêu đề")}
            </FieldLabel>
            <Input
              value={subject}
              onValueChange={setSubject}
              required
              placeholder={tr("Enter email subject", "Nhập tiêu đề email")}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
            />
          </Field>

          <Field>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Message", "Nội dung")}
              </FieldLabel>
              <div className="flex flex-wrap items-center gap-1">
                {MERGE_TAGS.map((item) => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => setBody((prev) => `${prev}${item.tag}`)}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 hover:bg-slate-100"
                  >
                    +{tr(item.en, item.vi)}
                  </button>
                ))}
              </div>
            </div>
            <Textarea
              value={body}
              onValueChange={setBody}
              rows={6}
              required
              className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900"
            />
            <FieldDescription className="text-xs text-slate-500">
              {tr(
                "Merge tags personalize each recipient's message.",
                "Thẻ hợp nhất cá nhân hóa nội dung gửi đến từng người nhận.",
              )}
            </FieldDescription>
          </Field>

          {previewLead ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {tr("Preview", "Xem trước")} ({previewLead.fullName} — {previewLead.company})
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {interpolatePreview(subject, previewFallbacks, previewLead)}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">
                {interpolatePreview(body, previewFallbacks, previewLead)}
              </p>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              {tr("Cancel", "Hủy")}
            </DialogClose>
            <Button
              onClick={handleSend}
              pendingAnnouncement={tr(
                "Sending mass email",
                "Đang gửi email hàng loạt",
              )}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 data-pending:opacity-60"
            >
              <MailIcon className="h-4 w-4" aria-hidden="true" />
              <span>{tr("Send Mass Email", "Gửi email hàng loạt")}</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
