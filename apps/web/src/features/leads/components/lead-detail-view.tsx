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
import { LeadCampaignsSection } from "@/features/record-links/components/lead-campaigns-section";
import { LeadDealsSection } from "@/features/record-links/components/lead-deals-section";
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
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">Loading lead details…</p>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Lead not found"}
        </p>
        <Link
          href="/leads"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Leads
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
              href="/leads"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Leads</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <CrmAvatar
                src={lead.avatarUrl}
                name={lead.fullName}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className={CRM_FORM_TITLE_CLASS}>{lead.fullName}</h1>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[lead.leadStatus]}`}
                  >
                    {getStatusLabel(lead.leadStatus)}
                  </span>
                </div>
                <p className={CRM_FORM_SUBTITLE_CLASS}>
                  {[lead.title, lead.company].filter(Boolean).join(" · ")}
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
      </div>

      <div className={CRM_FORM_BODY_CLASS}>
        <DetailTabs
          timeline={
            <RecordTimeline entityType="LEAD" entityId={lead.id} />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>Lead Information</h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label="Lead Owner"
                value={lead.owner?.name ?? "Unassigned"}
              />
              <DetailField label="First Name" value={lead.firstName} />
              <DetailField label="Last Name" value={lead.lastName} />
              <DetailField label="Company" value={lead.company} />
              <DetailField label="Title" value={lead.title} />
              <DetailField label="Email" value={lead.email} />
              <DetailField
                label="Secondary Email"
                value={lead.secondaryEmail}
              />
              <DetailField label="Phone" value={lead.phone} />
              <DetailField label="Mobile" value={lead.mobile} />
              <DetailField label="Fax" value={lead.fax} />
              <DetailField label="Website" value={lead.website} />
              <DetailField
                label="Lead Source"
                value={getSourceLabel(lead.leadSource)}
              />
              <DetailField
                label="Lead Status"
                value={getStatusLabel(lead.leadStatus)}
              />
              <DetailField label="Industry" value={lead.industry} />
              <DetailField
                label="No. of Employees"
                value={
                  lead.noOfEmployees !== null
                    ? String(lead.noOfEmployees)
                    : null
                }
              />
              <DetailField
                label="Annual Revenue"
                value={formatCurrency(lead.annualRevenue)}
              />
              <DetailField
                label="Rating"
                value={getRatingLabel(lead.rating)}
              />
              <DetailField
                label="Email Opt Out"
                value={lead.emailOptOut ? "Yes" : "No"}
              />
              <DetailField label="Skype ID" value={lead.skypeId} />
              <DetailField label="Twitter" value={lead.twitter} />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>Address</h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField label="Country / Region" value={lead.country} />
              <DetailField
                label="Flat / House No. / Building / Apartment Name"
                value={lead.building}
              />
              <DetailField label="Street Address" value={lead.street} />
              <DetailField label="City" value={lead.city} />
              <DetailField label="State / Province" value={lead.state} />
              <DetailField label="Zip / Postal Code" value={lead.zipCode} />
              <DetailField label="Coordinates" value={lead.coordinates} />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              Description Information
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {lead.description || "No description provided."}
            </p>
          </section>

          <LeadCampaignsSection leadId={lead.id} />
          <LeadDealsSection leadId={lead.id} />

          <NotesSection key={lead.id} entityType="LEAD" entityId={lead.id} />
          <DocumentsSection
            key={`documents-${lead.id}`}
            entityType="LEAD"
            entityId={lead.id}
          />
        </DetailTabs>
      </div>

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
