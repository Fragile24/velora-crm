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
  CheckCircle2Icon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  UserPlusIcon,
  XIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTenant } from "@/lib/tenant-context";
import { createOrganizationMemberAccount } from "../organization.api";
import type {
  MemberRole,
  OrganizationRole,
} from "../organization.types";

function generatePassword(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  let value = "Velora1!";
  for (const byte of bytes) {
    value += alphabet[byte % alphabet.length];
  }
  return value;
}

export function CreateMemberAccountDialog({
  open,
  onOpenChange,
  roles,
  currentActorBaseRole,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: OrganizationRole[];
  currentActorBaseRole?: string;
  onSuccess: () => void | Promise<void>;
}) {
  const { tenantSlug } = useTenant();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [roleId, setRoleId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    name: string;
    email: string;
    password: string;
    accountCreated: boolean;
  } | null>(null);

  const assignableRoles = roles.filter(
    (role) =>
      currentActorBaseRole === "OWNER" || role.baseRole !== "OWNER",
  );
  const defaultRoleId =
    roles.find((role) => role.slug === "member")?.id ??
    assignableRoles[0]?.id ??
    "";
  const selectedRoleId = roleId || defaultRoleId;

  const reset = () => {
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setRoleId("");
    setJobTitle("");
    setDepartment("");
    setSubmitting(false);
    setError(null);
    setCreated(null);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const member = await createOrganizationMemberAccount(tenantSlug, {
        name: name.trim(),
        email: email.trim(),
        password,
        organizationRoleId: selectedRoleId || null,
        role: (assignableRoles.find((role) => role.id === selectedRoleId)
          ?.baseRole ?? "MEMBER") as MemberRole,
        jobTitle: jobTitle.trim() || null,
        department: department.trim() || null,
      });

      setCreated({
        name: member.name,
        email: member.email,
        password,
        accountCreated: member.accountCreated,
      });
      toast.success(
        member.accountCreated
          ? `Account created for ${member.name}`
          : `${member.name} was added to the workspace`,
      );
      await onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create the account",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyCredentials = async () => {
    if (!created) return;
    const text = created.accountCreated
      ? `Email: ${created.email}\nPassword: ${created.password}`
      : `Email: ${created.email}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Credentials copied");
    } catch {
      toast.error("Could not copy to the clipboard");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <UserPlusIcon className="h-4 w-4" aria-hidden="true" />
              {created ? "Account ready" : "Create member account"}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate-600">
              {created
                ? "Share these sign-in details with the new team member."
                : "Create a ready-to-use account with email and password, or attach an existing Velora user to this workspace."}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close create account dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        {created ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
              <CheckCircle2Icon
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                {created.accountCreated
                  ? `${created.name} can sign in now with the credentials below.`
                  : `${created.name} already had a Velora account and was added to this workspace. Their existing password was not changed.`}
              </span>
            </div>

            <dl className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Email</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {created.email}
                </dd>
              </div>
              {created.accountCreated ? (
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Password
                  </dt>
                  <dd className="mt-0.5 break-all font-mono text-slate-900">
                    {created.password}
                  </dd>
                </div>
              ) : null}
            </dl>

            <p className="text-xs leading-5 text-slate-500">
              When they sign in with Google or Microsoft using this email, the
              account is matched automatically through OAuth.
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                onClick={copyCredentials}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <CopyIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {created.accountCreated ? "Copy credentials" : "Copy email"}
                </span>
              </Button>
              <Button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-700">
                  Full name <span className="text-red-600">*</span>
                </FieldLabel>
                <Input
                  value={name}
                  onValueChange={setName}
                  autoComplete="name"
                  placeholder="Elena Vance"
                  required
                  disabled={submitting}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </Field>
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-700">
                  Email address <span className="text-red-600">*</span>
                </FieldLabel>
                <Input
                  type="email"
                  value={email}
                  onValueChange={setEmail}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="elena@company.com"
                  required
                  disabled={submitting}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </Field>
            </div>

            <Field>
              <FieldLabel className="text-sm font-medium text-slate-700">
                Password <span className="text-red-600">*</span>
              </FieldLabel>
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onValueChange={setPassword}
                    autoComplete="new-password"
                    placeholder="At least 8 characters with a letter and number"
                    required
                    disabled={submitting}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 pr-10 text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
                  >
                    {showPassword ? (
                      <EyeOffIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generatePassword());
                    setShowPassword(true);
                  }}
                  disabled={submitting}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <KeyRoundIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Generate</span>
                </button>
              </div>
            </Field>

            <Field>
              <FieldLabel className="text-sm font-medium text-slate-700">
                Role
              </FieldLabel>
              <Select
                items={assignableRoles.map((role) => ({
                  value: role.id,
                  label: role.isSystem ? role.name : `${role.name} (Custom)`,
                }))}
                value={selectedRoleId || "__none__"}
                onValueChange={(next) => {
                  if (typeof next === "string" && next !== "__none__") {
                    setRoleId(next);
                  }
                }}
              >
                <SelectTrigger className="flex h-10 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon
                    className="h-4 w-4 text-slate-500"
                    aria-hidden="true"
                  />
                </SelectTrigger>
                <SelectContent className="max-h-64 min-w-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {assignableRoles.map((role) => (
                    <SelectItem
                      key={role.id}
                      value={role.id}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      {role.isSystem ? role.name : `${role.name} (Custom)`}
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

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-700">
                  Job title
                </FieldLabel>
                <Input
                  value={jobTitle}
                  onValueChange={setJobTitle}
                  placeholder="Account Executive"
                  disabled={submitting}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </Field>
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-700">
                  Department
                </FieldLabel>
                <Input
                  value={department}
                  onValueChange={setDepartment}
                  placeholder="Sales"
                  disabled={submitting}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </Field>
            </div>

            <p className="text-xs leading-5 text-slate-500">
              If this email already belongs to a Velora user, they are added to
              this workspace without changing their password.
            </p>

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              >
                {error}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-1">
              <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancel
              </DialogClose>
              <Button
                type="submit"
                disabled={
                  submitting || !name.trim() || !email.trim() || !password
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <UserPlusIcon className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? "Creating…" : "Create account"}</span>
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
