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
import { deleteLead, getLead } from "../leads.api";
import {
  formatCurrency,
  getRatingLabel,
  getSourceLabel,
  getStatusLabel,
  STATUS_BADGE_CLASSES,
} from "../leads.constants";
import type { LeadRecord } from "../leads.types";

function DetailItem({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="grid grid-cols-1 gap-1 border-b border-slate-100 py-2.5 sm:grid-cols-3">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 sm:col-span-2">{value || "—"}</dd>
    </div>
  );
}

export function LeadDetailView({ leadId }: { leadId: string }) {
  const router = useRouter();
  const { tenantSlug } = useTenant();
  const [lead, setLead] = useState<LeadRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getLead(leadId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setLead(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Lead not found");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [leadId, tenantSlug]);

  const handleDelete = async () => {
    if (!lead) return;
    await deleteLead(lead.id, tenantSlug);
    toast.success(`Deleted lead ${lead.fullName}`);
    router.push("/leads");
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading lead details…</p>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Lead not found"}
        </p>
        <Link href="/leads" className="text-sm font-medium text-blue-700 hover:underline">
          ← Back to Leads
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/leads"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Leads</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {lead.fullName}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[lead.leadStatus]}`}
            >
              {getStatusLabel(lead.leadStatus)}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            {[lead.title, lead.company].filter(Boolean).join(" · ")}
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
            render={<Link href={`/leads/${lead.id}/edit`} />}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <PencilIcon className="h-4 w-4" aria-hidden="true" />
            <span>Edit Lead</span>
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
          Lead Information
        </h2>
        <div className="grid gap-x-10 md:grid-cols-2">
          <dl>
            <DetailItem label="Lead Owner" value={lead.owner?.name ?? "Unassigned"} />
            <DetailItem label="First Name" value={lead.firstName} />
            <DetailItem label="Title" value={lead.title} />
            <DetailItem label="Phone" value={lead.phone} />
            <DetailItem label="Mobile" value={lead.mobile} />
            <DetailItem label="Lead Source" value={getSourceLabel(lead.leadSource)} />
            <DetailItem label="Industry" value={lead.industry} />
            <DetailItem label="Annual Revenue" value={formatCurrency(lead.annualRevenue)} />
            <DetailItem label="Email Opt Out" value={lead.emailOptOut ? "Yes" : "No"} />
          </dl>
          <dl>
            <DetailItem label="Company" value={lead.company} />
            <DetailItem label="Last Name" value={lead.lastName} />
            <DetailItem label="Email" value={lead.email} />
            <DetailItem label="Fax" value={lead.fax} />
            <DetailItem label="Website" value={lead.website} />
            <DetailItem label="Lead Status" value={getStatusLabel(lead.leadStatus)} />
            <DetailItem
              label="No. of Employees"
              value={lead.noOfEmployees !== null ? String(lead.noOfEmployees) : null}
            />
            <DetailItem label="Rating" value={getRatingLabel(lead.rating)} />
            <DetailItem label="Skype ID" value={lead.skypeId} />
            <DetailItem label="Secondary Email" value={lead.secondaryEmail} />
            <DetailItem label="Twitter" value={lead.twitter} />
          </dl>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Address</h2>
        <dl className="grid gap-x-10 md:grid-cols-2">
          <DetailItem label="Country / Region" value={lead.country} />
          <DetailItem
            label="Flat / House No. / Building / Apartment Name"
            value={lead.building}
          />
          <DetailItem label="Street Address" value={lead.street} />
          <DetailItem label="City" value={lead.city} />
          <DetailItem label="State / Province" value={lead.state} />
          <DetailItem label="Zip / Postal Code" value={lead.zipCode} />
          <DetailItem label="Coordinates" value={lead.coordinates} />
        </dl>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">
          Description Information
        </h2>
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {lead.description || "No description provided."}
        </p>
      </section>

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${lead.fullName}?`}
        description="This permanently deletes this lead from the workspace."
        confirmLabel="Delete Lead"
        onConfirm={handleDelete}
      />
    </div>
  );
}
