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
import { CrmAvatar } from "@/components/crm/crm-avatar";
import { DetailField } from "@/components/crm/detail-field";
import { DetailTabs } from "@/components/crm/detail-tabs";
import { RecordTimeline } from "@/features/history/components/record-timeline";
import {
  CRM_FORM_BAR_CLASS,
  CRM_FORM_BAR_INNER_CLASS,
  CRM_FORM_BODY_CLASS,
  CRM_FORM_GRID_CLASS,
  CRM_FORM_LEGEND_CLASS,
  CRM_FORM_SECTION_CLASS,
  CRM_FORM_SUBTITLE_CLASS,
  CRM_FORM_TITLE_CLASS,
} from "@/components/crm/form-styles";
import { DocumentsSection } from "@/features/documents/components/documents-section";
import { NotesSection } from "@/features/notes/components/notes-section";
import { useTenant } from "@/lib/tenant-context";
import { deleteAccount, getAccount } from "../accounts.api";
import {
  formatAccountRevenue,
  getAccountTypeLabel,
  TYPE_BADGE_CLASSES,
} from "../accounts.constants";
import type { AccountRecord } from "../accounts.types";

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
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">Loading account details…</p>
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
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
    <div className="flex flex-1 flex-col">
      <div className={`${CRM_FORM_BAR_CLASS} no-print`}>
        <div className={CRM_FORM_BAR_INNER_CLASS}>
          <div className="min-w-0 space-y-1">
            <Link
              href="/accounts"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Accounts</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <CrmAvatar
                src={account.avatarUrl}
                name={account.name}
                kind="organization"
                shape="square"
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className={CRM_FORM_TITLE_CLASS}>{account.name}</h1>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[account.type]}`}
                  >
                    {getAccountTypeLabel(account.type)}
                  </span>
                </div>
                <p className={CRM_FORM_SUBTITLE_CLASS}>
                  {[account.domain, account.industry]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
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
      </div>

      <div className={CRM_FORM_BODY_CLASS}>
        <DetailTabs
          timeline={
            <RecordTimeline entityType="ACCOUNT" entityId={account.id} />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>Account Information</h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label="Account Owner"
                value={account.owner?.name ?? "Unassigned"}
              />
              <DetailField label="Account Name" value={account.name} />
              <DetailField label="Domain" value={account.domain} />
              <DetailField
                label="Type"
                value={getAccountTypeLabel(account.type)}
              />
              <DetailField label="Industry" value={account.industry} />
              <DetailField label="Email" value={account.email} />
              <DetailField label="Phone" value={account.phone} />
              <DetailField label="Fax" value={account.fax} />
              <DetailField label="Website" value={account.website} />
              <DetailField
                label="No. of Employees"
                value={
                  account.noOfEmployees !== null
                    ? String(account.noOfEmployees)
                    : null
                }
              />
              <DetailField
                label="Annual Revenue"
                value={formatAccountRevenue(account.annualRevenue)}
              />
              <DetailField
                label="Contacts"
                value={String(account.contactCount)}
              />
              <DetailField label="Deals" value={String(account.dealCount)} />
              <DetailField
                label="Created"
                value={new Date(account.createdAt).toLocaleString()}
              />
              <DetailField
                label="Last Updated"
                value={new Date(account.updatedAt).toLocaleString()}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>Address</h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField label="Country / Region" value={account.country} />
              <DetailField
                label="Flat / House No. / Building / Apartment Name"
                value={account.building}
              />
              <DetailField label="Street Address" value={account.street} />
              <DetailField label="City" value={account.city} />
              <DetailField label="State / Province" value={account.state} />
              <DetailField label="Zip / Postal Code" value={account.zipCode} />
              <DetailField label="Coordinates" value={account.coordinates} />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              Description Information
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {account.description || "No description provided."}
            </p>
          </section>

          <NotesSection
            key={account.id}
            entityType="ACCOUNT"
            entityId={account.id}
          />
          <DocumentsSection
            key={`documents-${account.id}`}
            entityType="ACCOUNT"
            entityId={account.id}
          />
        </DetailTabs>
      </div>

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
