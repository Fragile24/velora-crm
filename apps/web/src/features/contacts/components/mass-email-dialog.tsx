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
import { sendMassEmail } from "../contacts.api";
import type { BulkContactTarget, ContactRecord } from "../contacts.types";

const MERGE_TAGS = [
  { tag: "{{firstName}}", label: "First Name" },
  { tag: "{{lastName}}", label: "Last Name" },
  { tag: "{{company}}", label: "Company" },
  { tag: "{{title}}", label: "Title" },
  { tag: "{{department}}", label: "Department" },
];

interface MassEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BulkContactTarget;
  targetCount: number;
  sampleContacts: ContactRecord[];
  tenantSlug: string;
  onSuccess: () => void;
}

function interpolatePreview(text: string, sample?: ContactRecord): string {
  if (!sample) return text;
  return text
    .replaceAll("{{firstName}}", sample.firstName || "there")
    .replaceAll("{{lastName}}", sample.lastName)
    .replaceAll("{{company}}", sample.companyName ?? "your company")
    .replaceAll("{{title}}", sample.title || "team")
    .replaceAll("{{department}}", sample.department ?? "your team");
}

export function MassEmailDialog({
  open,
  onOpenChange,
  target,
  targetCount,
  sampleContacts,
  tenantSlug,
  onSuccess,
}: MassEmailDialogProps) {
  const [subject, setSubject] = useState("Quick follow-up from Velora CRM");
  const [body, setBody] = useState(
    "Hi {{firstName}},\n\nFollowing up with {{company}} to see if we can schedule a brief intro call this week.\n\nBest regards,\nVelora Team",
  );
  const [error, setError] = useState<string | null>(null);

  const optedOutSampleCount = sampleContacts.filter(
    (contact) => contact.emailOptOut,
  ).length;
  const noEmailSampleCount = sampleContacts.filter(
    (contact) => !contact.emailOptOut && !contact.email,
  ).length;
  const previewContact =
    sampleContacts.find(
      (contact) => !contact.emailOptOut && contact.email,
    ) ?? sampleContacts[0];

  const handleSend = async () => {
    setError(null);
    if (!subject.trim() || !body.trim()) {
      setError("Subject and message body are required.");
      return;
    }

    try {
      const result = await sendMassEmail(
        { ...target, subject: subject.trim(), body: body.trim() },
        tenantSlug,
      );
      const skippedTotal =
        result.skippedOptOutCount + result.skippedNoEmailCount;
      toast.success(`Mass email queued for ${result.recipientCount} contact(s)`, {
        description:
          skippedTotal > 0
            ? `Skipped ${result.skippedOptOutCount} opted-out and ${result.skippedNoEmailCount} without email.`
            : `Subject: ${result.subject}`,
      });
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send mass email");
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
              Mass Email Contacts
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              Compose an email for{" "}
              <strong className="font-semibold text-slate-900">
                {targetCount} selected contact(s)
              </strong>
              . Contacts marked Email Opt Out or missing an email are
              automatically excluded.
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close mass email dialog"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        {optedOutSampleCount > 0 || noEmailSampleCount > 0 ? (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertTriangleIcon
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>
              Among visible selected contacts: {optedOutSampleCount} opted out
              of email and {noEmailSampleCount} missing an email address will
              be skipped automatically.
            </span>
          </div>
        ) : null}

        <div className="mt-4 space-y-4">
          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              Subject
            </FieldLabel>
            <Input
              value={subject}
              onValueChange={setSubject}
              required
              placeholder="Enter email subject"
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
            />
          </Field>

          <Field>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FieldLabel className="text-xs font-medium text-slate-700">
                Message
              </FieldLabel>
              <div className="flex flex-wrap items-center gap-1">
                {MERGE_TAGS.map((item) => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => setBody((prev) => `${prev}${item.tag}`)}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 hover:bg-slate-100"
                  >
                    +{item.label}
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
              Merge tags personalize each recipient&apos;s message.
            </FieldDescription>
          </Field>

          {previewContact ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Preview ({previewContact.fullName} —{" "}
                {previewContact.companyName ?? "No company"})
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {interpolatePreview(subject, previewContact)}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">
                {interpolatePreview(body, previewContact)}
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
              Cancel
            </DialogClose>
            <Button
              onClick={handleSend}
              pendingAnnouncement="Sending mass email"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 data-pending:opacity-60"
            >
              <MailIcon className="h-4 w-4" aria-hidden="true" />
              <span>Send Mass Email</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
