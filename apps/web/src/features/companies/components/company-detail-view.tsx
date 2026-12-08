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
import { deleteCompany, getCompany } from "../companies.api";
import {
  formatCompanyRevenue,
  getCompanyTypeLabel,
  TYPE_BADGE_CLASSES,
} from "../companies.constants";
import type { CompanyRecord } from "../companies.types";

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

export function CompanyDetailView({ companyId }: { companyId: string }) {
  const router = useRouter();
  const { tenantSlug } = useTenant();
  const [company, setCompany] = useState<CompanyRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getCompany(companyId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setCompany(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Company not found");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companyId, tenantSlug]);

  const handleDelete = async () => {
    if (!company) return;
    await deleteCompany(company.id, tenantSlug);
    toast.success(`Deleted company ${company.name}`);
    router.push("/companies");
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading company details…</p>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Company not found"}
        </p>
        <Link
          href="/companies"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Companies
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/companies"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Companies</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {company.name}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[company.type]}`}
            >
              {getCompanyTypeLabel(company.type)}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            {[company.domain, company.industry].filter(Boolean).join(" · ")}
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
            render={<Link href={`/companies/${company.id}/edit`} />}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <PencilIcon className="h-4 w-4" aria-hidden="true" />
            <span>Edit Company</span>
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
          Company Information
        </h2>
        <div className="grid gap-x-10 md:grid-cols-2">
          <dl>
            <DetailItem
              label="Company Owner"
              value={company.owner?.name ?? "Unassigned"}
            />
            <DetailItem label="Company Name" value={company.name} />
            <DetailItem label="Domain" value={company.domain} />
            <DetailItem
              label="Type"
              value={getCompanyTypeLabel(company.type)}
            />
            <DetailItem label="Industry" value={company.industry} />
            <DetailItem label="Email" value={company.email} />
            <DetailItem label="Phone" value={company.phone} />
            <DetailItem label="Fax" value={company.fax} />
          </dl>
          <dl>
            <DetailItem label="Website" value={company.website} />
            <DetailItem
              label="No. of Employees"
              value={
                company.noOfEmployees !== null
                  ? String(company.noOfEmployees)
                  : null
              }
            />
            <DetailItem
              label="Annual Revenue"
              value={formatCompanyRevenue(company.annualRevenue)}
            />
            <DetailItem label="Contacts" value={String(company.contactCount)} />
            <DetailItem label="Deals" value={String(company.dealCount)} />
            <DetailItem
              label="Created"
              value={new Date(company.createdAt).toLocaleString()}
            />
            <DetailItem
              label="Last Updated"
              value={new Date(company.updatedAt).toLocaleString()}
            />
          </dl>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Address</h2>
        <dl className="grid gap-x-10 md:grid-cols-2">
          <DetailItem label="Country / Region" value={company.country} />
          <DetailItem
            label="Flat / House No. / Building / Apartment Name"
            value={company.building}
          />
          <DetailItem label="Street Address" value={company.street} />
          <DetailItem label="City" value={company.city} />
          <DetailItem label="State / Province" value={company.state} />
          <DetailItem label="Zip / Postal Code" value={company.zipCode} />
          <DetailItem label="Coordinates" value={company.coordinates} />
        </dl>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">
          Description Information
        </h2>
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {company.description || "No description provided."}
        </p>
      </section>

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${company.name}?`}
        description="This permanently deletes this company. Its contacts and deals stay, but will no longer be linked to a company."
        confirmLabel="Delete Company"
        onConfirm={handleDelete}
      />
    </div>
  );
}
