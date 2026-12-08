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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Textarea } from "@ui-sdk/react/textarea";
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, ChevronDownIcon, MailPlusIcon, XIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTenant } from "@/lib/tenant-context";
import {
  bulkCreateOrganizationInvitations,
  createOrganizationInvitation,
} from "../organization.api";
import type { OrganizationRole } from "../organization.types";

const EXPIRY_OPTIONS = [
  { value: "1", label: "24 hours" },
  { value: "3", label: "3 days" },
  { value: "7", label: "7 days (default)" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];

interface InviteMemberDialogProps {
  open: boolean;
  mode: "single" | "bulk";
  roles: OrganizationRole[];
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function InviteMemberDialog({
  open,
  mode,
  roles,
  onOpenChange,
  onSuccess,
}: InviteMemberDialogProps) {
  const { tenantSlug, currentActor } = useTenant();
  const isOwner = currentActor?.baseRole === "OWNER";
  const assignableRoles = roles.filter(
    (role) => isOwner || role.baseRole !== "OWNER",
  );
  const defaultRoleId =
    assignableRoles.find((r) => r.slug === "member")?.id ??
    assignableRoles[0]?.id ??
    "";

  const [email, setEmail] = useState("");
  const [bulkEmails, setBulkEmails] = useState("");
  const [roleId, setRoleId] = useState(defaultRoleId);
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveRoleId = assignableRoles.some((r) => r.id === roleId)
    ? roleId
    : defaultRoleId;

  const roleItems = assignableRoles.map((role) => ({
    value: role.id,
    label: role.isSystem ? role.name : `${role.name} (Custom)`,
  }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const selectedRole = assignableRoles.find(
        (r) => r.id === effectiveRoleId,
      );
      const basePayload = {
        role: selectedRole?.baseRole ?? ("MEMBER" as const),
        organizationRoleId: selectedRole?.id ?? null,
        expiresInDays: Number(expiresInDays),
        message: message.trim() || null,
      };

      if (mode === "single") {
        const created = await createOrganizationInvitation(tenantSlug, {
          ...basePayload,
          email: email.trim(),
        });
        toast.success(`Invitation created for ${created.email}`);
        setEmail("");
      } else {
        const emails = bulkEmails
          .split(/[\n,;]+/)
          .map((item) => item.trim())
          .filter(Boolean);
        const result = await bulkCreateOrganizationInvitations(tenantSlug, {
          ...basePayload,
          emails,
        });
        if (result.created.length > 0) {
          toast.success(
            `Sent ${result.created.length} invitation(s)${
              result.skipped.length > 0
                ? `, skipped ${result.skipped.length}`
                : ""
            }`,
          );
        }
        if (result.skipped.length > 0 && result.created.length === 0) {
          setError(
            result.skipped.map((s) => `${s.email}: ${s.reason}`).join(" • "),
          );
          setSubmitting(false);
          return;
        }
        setBulkEmails("");
      }

      setMessage("");
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send invitation",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="w-full max-w-lg p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold text-slate-900">
              {mode === "single"
                ? "Invite a Team Member"
                : "Bulk Invite Members"}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {mode === "single"
                ? "Generate a secure, expiring join link with a pre-assigned RBAC role."
                : "Paste multiple email addresses separated by commas or new lines (up to 50)."}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close invite dialog"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "single" ? (
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Work Email *
              </FieldLabel>
              <Input
                name="inviteEmail"
                type="email"
                value={email}
                onValueChange={setEmail}
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="teammate@company.com"
                required
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </Field>
          ) : (
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Email Addresses *
              </FieldLabel>
              <Textarea
                name="bulkEmails"
                value={bulkEmails}
                onValueChange={setBulkEmails}
                rows={4}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={"alice@company.com\nbob@company.com, carol@company.com"}
                required
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
              />
              <FieldDescription className="text-xs text-slate-500">
                Existing members and duplicate pending invites will be skipped
                automatically.
              </FieldDescription>
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Assigned Role
              </FieldLabel>
              <Select
                items={roleItems}
                value={effectiveRoleId}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setRoleId(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {roleItems.map((item) => (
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

            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Link Expiration
              </FieldLabel>
              <Select
                items={EXPIRY_OPTIONS}
                value={expiresInDays}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setExpiresInDays(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {EXPIRY_OPTIONS.map((item) => (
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
          </div>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              Welcome Message (Optional)
            </FieldLabel>
            <Textarea
              name="welcomeMessage"
              value={message}
              onValueChange={setMessage}
              rows={2}
              placeholder="Welcome to our CRM workspace! Join to collaborate on accounts and deals."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </Field>

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <MailPlusIcon className="h-4 w-4" aria-hidden="true" />
              {submitting
                ? "Sending…"
                : mode === "single"
                  ? "Send Invitation"
                  : "Send Bulk Invites"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
