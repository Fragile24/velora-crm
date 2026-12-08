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
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading campaign details…</p>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/campaigns"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Campaigns</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {campaign.name}
            </h1>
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
          <p className="text-sm text-slate-600">
            {campaign.owner?.name ?? "Unassigned"}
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

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Campaign Information
        </h2>
        <div className="grid gap-x-10 md:grid-cols-2">
          <dl>
            <DetailItem
              label="Campaign Owner"
              value={campaign.owner?.name ?? "Unassigned"}
            />
            <DetailItem label="Campaign Name" value={campaign.name} />
            <DetailItem
              label="Type"
              value={getCampaignTypeLabel(campaign.type)}
            />
            <DetailItem
              label="Status"
              value={getCampaignStatusLabel(campaign.status)}
            />
            <DetailItem
              label="Start Date"
              value={formatCampaignDate(campaign.startDate)}
            />
            <DetailItem
              label="End Date"
              value={formatCampaignDate(campaign.endDate)}
            />
          </dl>
          <dl>
            <DetailItem
              label="Budget"
              value={formatCampaignMoney(campaign.budget)}
            />
            <DetailItem
              label="Expected Revenue"
              value={formatCampaignMoney(campaign.expectedRevenue)}
            />
            <DetailItem
              label="Created"
              value={new Date(campaign.createdAt).toLocaleString()}
            />
            <DetailItem
              label="Last Updated"
              value={new Date(campaign.updatedAt).toLocaleString()}
            />
          </dl>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">
          Description Information
        </h2>
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {campaign.description || "No description provided."}
        </p>
      </section>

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
