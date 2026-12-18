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
  const { tenantSlug, can } = useTenant();
  const { tr, locale, formatDateTime } = useI18n();
  const canUpdate = can("deals:update");
  const canDelete = can("deals:delete");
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
        setError(err instanceof Error ? err.message : "__not_found__");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dealId, tenantSlug]);

  const handleDelete = async () => {
    if (!deal) return;
    await deleteDeal(deal.id, tenantSlug);
    toast.success(
      tr(`Deleted deal ${deal.title}`, `Đã xóa cơ hội ${deal.title}`),
    );
    router.push("/deals");
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">
          {tr("Loading deal details…", "Đang tải chi tiết cơ hội…")}
        </p>
      </div>
    );
  }

  if (error || !deal) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {!error || error === "__not_found__"
            ? tr("Deal not found", "Không tìm thấy cơ hội")
            : error}
        </p>
        <Link
          href="/deals"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {tr("← Back to Deals", "← Quay lại danh sách cơ hội")}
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
              <span>{tr("Back to Deals", "Quay lại danh sách cơ hội")}</span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className={CRM_FORM_TITLE_CLASS}>{deal.title}</h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STAGE_BADGE_CLASSES[deal.stage]}`}
                >
                  {getStageLabel(deal.stage, locale)}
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
              <span>{tr("Print", "In")}</span>
            </Button>
            {canUpdate ? (
              <Button
                render={<Link href={`/deals/${deal.id}/edit`} />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
                <span>{tr("Edit Deal", "Chỉnh sửa cơ hội")}</span>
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
          timeline={<RecordTimeline entityType="DEAL" entityId={deal.id} />}
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Deal Information", "Thông tin cơ hội")}
            </h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label={tr("Deal Owner", "Người phụ trách")}
                value={deal.owner?.name ?? tr("Unassigned", "Chưa phân công")}
              />
              <DetailField
                label={tr("Deal Title", "Tên cơ hội")}
                value={deal.title}
              />
              <DetailField
                label={tr("Account", "Công ty")}
                value={deal.accountName}
              />
              <DetailField
                label={tr("Contact", "Liên hệ")}
                value={deal.contactName}
              />
              <DetailField
                label={tr("Stage", "Giai đoạn")}
                value={getStageLabel(deal.stage, locale)}
              />
              <DetailField
                label={tr("Deal Value", "Giá trị cơ hội")}
                value={formatDealValue(deal.value, deal.currency, locale)}
              />
              <DetailField
                label={tr("Currency", "Tiền tệ")}
                value={deal.currency}
              />
              <DetailField
                label={tr("Expected Close", "Ngày chốt dự kiến")}
                value={formatDealDate(deal.expectedCloseAt, locale)}
              />
              <DetailField
                label={tr("Contact Email", "Email liên hệ")}
                value={deal.contact?.email ?? null}
              />
              <DetailField
                label={tr("Created", "Ngày tạo")}
                value={formatDateTime(deal.createdAt)}
              />
              <DetailField
                label={tr("Last Updated", "Cập nhật lần cuối")}
                value={formatDateTime(deal.updatedAt)}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Description Information", "Thông tin mô tả")}
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {deal.description ||
                tr("No description provided.", "Chưa có mô tả.")}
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

      {canDelete ? (
        <ConfirmDeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={tr(`Delete ${deal.title}?`, `Xóa ${deal.title}?`)}
          description={tr(
            "This permanently deletes this deal from the workspace.",
            "Thao tác này sẽ xóa vĩnh viễn cơ hội này khỏi không gian làm việc.",
          )}
          confirmLabel={tr("Delete Deal", "Xóa cơ hội")}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
