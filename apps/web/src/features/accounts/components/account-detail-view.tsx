"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import {
  ArrowLeftIcon,
  PencilIcon,
  PrinterIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { useTenant } from "@/lib/tenant-context";
import { deleteAccount, getAccount } from "../accounts.api";
import {
  formatAccountRevenue,
  getAccountTypeLabel,
  TYPE_BADGE_CLASSES,
} from "../accounts.constants";
import type { AccountRecord } from "../accounts.types";

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="grid grid-cols-1 gap-1 border-b border-slate-100 py-2.5 sm:grid-cols-3">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 sm:col-span-2">{value || "—"}</dd>
    </div>
  );
}

export function AccountDetailView({ accountId }: { accountId: string }) {
  const router = useRouter();
  const { tenantSlug } = useTenant();
  const [account, setAccount] = useState<AccountRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getAccount(accountId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setAccount(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Account not found");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accountId, tenantSlug]);

  const handleDelete = async () => {
    if (!account) return;
    await deleteAccount(account.id, tenantSlug);
    toast.success(`Deleted account ${account.name}`);
    router.push("/accounts");
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading account details…</p>
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Account not found"}
        </p>
        <Link
          href="/accounts"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Accounts
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/accounts"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Accounts</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {account.name}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[account.type]}`}
            >
              {getAccountTypeLabel(account.type)}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            {[account.domain, account.industry].filter(Boolean).join(" · ")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <PrinterIcon className="h-4 w-4" aria-hidden="true" />
            <span>Print</span>
          </Button>
          <Button
            render={<Link href={`/accounts/${account.id}/edit`} />}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <PencilIcon className="h-4 w-4" aria-hidden="true" />
            <span>Edit Account</span>
          </Button>
          <Button
            onClick={() => setDeleteOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <Trash2Icon className="h-4 w-4" aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Account Information
        </h2>
        <div className="grid gap-x-10 md:grid-cols-2">
          <dl>
            <DetailItem
              label="Account Owner"
              value={account.owner?.name ?? "Unassigned"}
            />
            <DetailItem label="Account Name" value={account.name} />
            <DetailItem label="Domain" value={account.domain} />
            <DetailItem
              label="Type"
              value={getAccountTypeLabel(account.type)}
            />
            <DetailItem label="Industry" value={account.industry} />
            <DetailItem label="Email" value={account.email} />
            <DetailItem label="Phone" value={account.phone} />
            <DetailItem label="Fax" value={account.fax} />
          </dl>
          <dl>
            <DetailItem label="Website" value={account.website} />
            <DetailItem
              label="No. of Employees"
              value={
                account.noOfEmployees !== null
                  ? String(account.noOfEmployees)
                  : null
              }
            />
            <DetailItem
              label="Annual Revenue"
              value={formatAccountRevenue(account.annualRevenue)}
            />
            <DetailItem label="Contacts" value={String(account.contactCount)} />
            <DetailItem label="Deals" value={String(account.dealCount)} />
            <DetailItem
              label="Created"
              value={new Date(account.createdAt).toLocaleString()}
            />
            <DetailItem
              label="Last Updated"
              value={new Date(account.updatedAt).toLocaleString()}
            />
          </dl>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Address</h2>
        <dl className="grid gap-x-10 md:grid-cols-2">
          <DetailItem label="Country / Region" value={account.country} />
          <DetailItem
            label="Flat / House No. / Building / Apartment Name"
            value={account.building}
          />
          <DetailItem label="Street Address" value={account.street} />
          <DetailItem label="City" value={account.city} />
          <DetailItem label="State / Province" value={account.state} />
          <DetailItem label="Zip / Postal Code" value={account.zipCode} />
          <DetailItem label="Coordinates" value={account.coordinates} />
        </dl>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">
          Description Information
        </h2>
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {account.description || "No description provided."}
        </p>
      </section>

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${account.name}?`}
        description="This permanently deletes this account. Its contacts and deals stay, but will no longer be linked to a account."
        confirmLabel="Delete Account"
        onConfirm={handleDelete}
      />
    </div>
  );
}
