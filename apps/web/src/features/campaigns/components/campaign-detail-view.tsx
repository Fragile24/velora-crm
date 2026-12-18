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
import { useI18n } from "@/lib/i18n/i18n-context";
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
  const { tenantSlug, can } = useTenant();
  const { tr, locale, formatDateTime } = useI18n();
  const canUpdate = can("campaigns:update");
  const canDelete = can("campaigns:delete");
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
        setError(
          err instanceof Error
            ? err.message
            : tr("Campaign not found", "Không tìm thấy chiến dịch"),
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [campaignId, tenantSlug, tr]);

  const handleDelete = async () => {
    if (!campaign) return;
    await deleteCampaign(campaign.id, tenantSlug);
    toast.success(
      tr(
        `Deleted campaign ${campaign.name}`,
        `Đã xóa chiến dịch ${campaign.name}`,
      ),
    );
    router.push("/campaigns");
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">
          {tr("Loading campaign details…", "Đang tải chi tiết chiến dịch…")}
        </p>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {error ?? tr("Campaign not found", "Không tìm thấy chiến dịch")}
        </p>
        <Link
          href="/campaigns"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {tr("← Back to Campaigns", "← Quay lại danh sách chiến dịch")}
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
              <span>
                {tr("Back to Campaigns", "Quay lại danh sách chiến dịch")}
              </span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className={CRM_FORM_TITLE_CLASS}>{campaign.name}</h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[campaign.status]}`}
                >
                  {getCampaignStatusLabel(campaign.status, locale)}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[campaign.type]}`}
                >
                  {getCampaignTypeLabel(campaign.type, locale)}
                </span>
              </div>
              <p className={CRM_FORM_SUBTITLE_CLASS}>
                {campaign.owner?.name ?? tr("Unassigned", "Chưa phân công")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <PrinterIcon className="h-4 w-4" aria-hidden="true" />
              <span>{tr("Print", "In")}</span>
            </Button>
            {canUpdate ? (
              <Button
                render={<Link href={`/campaigns/${campaign.id}/edit`} />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
                <span>{tr("Edit Campaign", "Chỉnh sửa chiến dịch")}</span>
              </Button>
            ) : null}
            {canDelete ? (
              <Button
                onClick={() => setDeleteOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tr("Delete", "Xóa")}</span>
              </Button>
            ) : null}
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
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Campaign Information", "Thông tin chiến dịch")}
            </h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label={tr("Campaign Owner", "Người phụ trách")}
                value={
                  campaign.owner?.name ?? tr("Unassigned", "Chưa phân công")
                }
              />
              <DetailField
                label={tr("Campaign Name", "Tên chiến dịch")}
                value={campaign.name}
              />
              <DetailField
                label={tr("Type", "Loại")}
                value={getCampaignTypeLabel(campaign.type, locale)}
              />
              <DetailField
                label={tr("Status", "Trạng thái")}
                value={getCampaignStatusLabel(campaign.status, locale)}
              />
              <DetailField
                label={tr("Start Date", "Ngày bắt đầu")}
                value={formatCampaignDate(campaign.startDate, locale)}
              />
              <DetailField
                label={tr("End Date", "Ngày kết thúc")}
                value={formatCampaignDate(campaign.endDate, locale)}
              />
              <DetailField
                label={tr("Budget", "Ngân sách")}
                value={formatCampaignMoney(campaign.budget, locale)}
              />
              <DetailField
                label={tr("Expected Revenue", "Doanh thu dự kiến")}
                value={formatCampaignMoney(campaign.expectedRevenue, locale)}
              />
              <DetailField
                label={tr("Created", "Ngày tạo")}
                value={formatDateTime(campaign.createdAt)}
              />
              <DetailField
                label={tr("Last Updated", "Cập nhật lần cuối")}
                value={formatDateTime(campaign.updatedAt)}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Description Information", "Thông tin mô tả")}
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {campaign.description ||
                tr("No description provided.", "Chưa có mô tả.")}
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

      {canDelete ? (
        <ConfirmDeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={tr(`Delete ${campaign.name}?`, `Xóa ${campaign.name}?`)}
          description={tr(
            "This permanently deletes this campaign from the workspace.",
            "Thao tác này sẽ xóa vĩnh viễn chiến dịch này khỏi không gian làm việc.",
          )}
          confirmLabel={tr("Delete Campaign", "Xóa chiến dịch")}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
