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
import { LinkedLeadsSection } from "@/features/record-links/components/linked-leads-section";
import { useTenant } from "@/lib/tenant-context";
import { deleteCampaign, getCampaign } from "../campaigns.api";
import {
  formatCampaignDate,
  formatCampaignMoney,
  getCampaignStatusLabel,
  getCampaignTypeLabel,
  STATUS_BADGE_CLASSES,
  TYPE_BADGE_CLASSES,
} from "../campaigns.constants";
import type { CampaignRecord } from "../campaigns.types";

export function CampaignDetailView({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const { tenantSlug } = useTenant();
  const [campaign, setCampaign] = useState<CampaignRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getCampaign(campaignId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setCampaign(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Campaign not found");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [campaignId, tenantSlug]);

  const handleDelete = async () => {
    if (!campaign) return;
    await deleteCampaign(campaign.id, tenantSlug);
    toast.success(`Deleted campaign ${campaign.name}`);
    router.push("/campaigns");
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">Loading campaign details…</p>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Campaign not found"}
        </p>
        <Link
          href="/campaigns"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Campaigns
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
              href="/campaigns"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Campaigns</span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className={CRM_FORM_TITLE_CLASS}>{campaign.name}</h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[campaign.status]}`}
                >
                  {getCampaignStatusLabel(campaign.status)}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[campaign.type]}`}
                >
                  {getCampaignTypeLabel(campaign.type)}
                </span>
              </div>
              <p className={CRM_FORM_SUBTITLE_CLASS}>
                {campaign.owner?.name ?? "Unassigned"}
              </p>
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
              render={<Link href={`/campaigns/${campaign.id}/edit`} />}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              <PencilIcon className="h-4 w-4" aria-hidden="true" />
              <span>Edit Campaign</span>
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
            <RecordTimeline entityType="CAMPAIGN" entityId={campaign.id} />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>Campaign Information</h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label="Campaign Owner"
                value={campaign.owner?.name ?? "Unassigned"}
              />
              <DetailField label="Campaign Name" value={campaign.name} />
              <DetailField
                label="Type"
                value={getCampaignTypeLabel(campaign.type)}
              />
              <DetailField
                label="Status"
                value={getCampaignStatusLabel(campaign.status)}
              />
              <DetailField
                label="Start Date"
                value={formatCampaignDate(campaign.startDate)}
              />
              <DetailField
                label="End Date"
                value={formatCampaignDate(campaign.endDate)}
              />
              <DetailField
                label="Budget"
                value={formatCampaignMoney(campaign.budget)}
              />
              <DetailField
                label="Expected Revenue"
                value={formatCampaignMoney(campaign.expectedRevenue)}
              />
              <DetailField
                label="Created"
                value={new Date(campaign.createdAt).toLocaleString()}
              />
              <DetailField
                label="Last Updated"
                value={new Date(campaign.updatedAt).toLocaleString()}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              Description Information
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {campaign.description || "No description provided."}
            </p>
          </section>

          <LinkedLeadsSection mode="campaign" sourceId={campaign.id} />

          <NotesSection
            key={campaign.id}
            entityType="CAMPAIGN"
            entityId={campaign.id}
          />
          <DocumentsSection
            key={`documents-${campaign.id}`}
            entityType="CAMPAIGN"
            entityId={campaign.id}
          />
        </DetailTabs>
      </div>

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${campaign.name}?`}
        description="This permanently deletes this campaign from the workspace."
        confirmLabel="Delete Campaign"
        onConfirm={handleDelete}
      />
    </div>
  );
}
