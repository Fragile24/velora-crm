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
import { deleteDeal, getDeal } from "../deals.api";
import {
  formatDealDate,
  formatDealValue,
  getStageLabel,
  STAGE_BADGE_CLASSES,
} from "../deals.constants";
import type { DealRecord } from "../deals.types";

export function DealDetailView({ dealId }: { dealId: string }) {
  const router = useRouter();
  const { tenantSlug } = useTenant();
  const [deal, setDeal] = useState<DealRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getDeal(dealId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setDeal(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Deal not found");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dealId, tenantSlug]);

  const handleDelete = async () => {
    if (!deal) return;
    await deleteDeal(deal.id, tenantSlug);
    toast.success(`Deleted deal ${deal.title}`);
    router.push("/deals");
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">Loading deal details…</p>
      </div>
    );
  }

  if (error || !deal) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Deal not found"}
        </p>
        <Link
          href="/deals"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Deals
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
              href="/deals"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Deals</span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className={CRM_FORM_TITLE_CLASS}>{deal.title}</h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STAGE_BADGE_CLASSES[deal.stage]}`}
                >
                  {getStageLabel(deal.stage)}
                </span>
              </div>
              <p className={CRM_FORM_SUBTITLE_CLASS}>
                {[deal.accountName, deal.contactName]
                  .filter(Boolean)
                  .join(" · ")}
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
              render={<Link href={`/deals/${deal.id}/edit`} />}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              <PencilIcon className="h-4 w-4" aria-hidden="true" />
              <span>Edit Deal</span>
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
          timeline={<RecordTimeline entityType="DEAL" entityId={deal.id} />}
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>Deal Information</h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label="Deal Owner"
                value={deal.owner?.name ?? "Unassigned"}
              />
              <DetailField label="Deal Title" value={deal.title} />
              <DetailField label="Account" value={deal.accountName} />
              <DetailField label="Contact" value={deal.contactName} />
              <DetailField label="Stage" value={getStageLabel(deal.stage)} />
              <DetailField
                label="Deal Value"
                value={formatDealValue(deal.value, deal.currency)}
              />
              <DetailField label="Currency" value={deal.currency} />
              <DetailField
                label="Expected Close"
                value={formatDealDate(deal.expectedCloseAt)}
              />
              <DetailField
                label="Contact Email"
                value={deal.contact?.email ?? null}
              />
              <DetailField
                label="Created"
                value={new Date(deal.createdAt).toLocaleString()}
              />
              <DetailField
                label="Last Updated"
                value={new Date(deal.updatedAt).toLocaleString()}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              Description Information
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {deal.description || "No description provided."}
            </p>
          </section>

          <LinkedLeadsSection mode="deal" sourceId={deal.id} />

          <NotesSection key={deal.id} entityType="DEAL" entityId={deal.id} />
          <DocumentsSection
            key={`documents-${deal.id}`}
            entityType="DEAL"
            entityId={deal.id}
          />
        </DetailTabs>
      </div>

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${deal.title}?`}
        description="This permanently deletes this deal from the workspace."
        confirmLabel="Delete Deal"
        onConfirm={handleDelete}
      />
    </div>
  );
}
