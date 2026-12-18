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
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { deleteLead, getLead } from "../leads.api";
import {
  formatCurrency,
  getIndustryLabel,
  getRatingLabel,
  getSourceLabel,
  getStatusLabel,
  STATUS_BADGE_CLASSES,
} from "../leads.constants";
import type { LeadRecord } from "../leads.types";

export function LeadDetailView({ leadId }: { leadId: string }) {
  const router = useRouter();
  const { tenantSlug, can } = useTenant();
  const { tr, locale, currency } = useI18n();
  const canUpdate = can("leads:update");
  const canDelete = can("leads:delete");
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
        setError(err instanceof Error ? err.message : "__not_found__");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [leadId, tenantSlug]);

  const handleDelete = async () => {
    if (!lead) return;
    await deleteLead(lead.id, tenantSlug);
    toast.success(
      tr(
        `Deleted lead ${lead.fullName}`,
        `Đã xóa khách hàng tiềm năng ${lead.fullName}`,
      ),
    );
    router.push("/leads");
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">
          {tr("Loading lead details…", "Đang tải thông tin khách hàng tiềm năng…")}
        </p>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {error && error !== "__not_found__"
            ? error
            : tr("Lead not found", "Không tìm thấy khách hàng tiềm năng")}
        </p>
        <Link
          href="/leads"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {tr("← Back to Leads", "← Quay lại danh sách")}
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
              <span>{tr("Back to Leads", "Quay lại danh sách")}</span>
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
                    {getStatusLabel(lead.leadStatus, locale)}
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
              <span>{tr("Print", "In")}</span>
            </Button>
            {canUpdate ? (
              <Button
                render={<Link href={`/leads/${lead.id}/edit`} />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
                <span>{tr("Edit Lead", "Chỉnh sửa")}</span>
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
            <RecordTimeline entityType="LEAD" entityId={lead.id} />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Lead Information", "Thông tin khách hàng tiềm năng")}
            </h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label={tr("Lead Owner", "Người phụ trách")}
                value={lead.owner?.name ?? tr("Unassigned", "Chưa phân công")}
              />
              <DetailField
                label={tr("First Name", "Tên")}
                value={lead.firstName}
              />
              <DetailField
                label={tr("Last Name", "Họ")}
                value={lead.lastName}
              />
              <DetailField
                label={tr("Company", "Công ty")}
                value={lead.company}
              />
              <DetailField
                label={tr("Title", "Chức danh")}
                value={lead.title}
              />
              <DetailField label={tr("Email", "Email")} value={lead.email} />
              <DetailField
                label={tr("Secondary Email", "Email phụ")}
                value={lead.secondaryEmail}
              />
              <DetailField
                label={tr("Phone", "Điện thoại")}
                value={lead.phone}
              />
              <DetailField
                label={tr("Mobile", "Di động")}
                value={lead.mobile}
              />
              <DetailField label={tr("Fax", "Fax")} value={lead.fax} />
              <DetailField
                label={tr("Website", "Website")}
                value={lead.website}
              />
              <DetailField
                label={tr("Lead Source", "Nguồn khách hàng")}
                value={getSourceLabel(lead.leadSource, locale)}
              />
              <DetailField
                label={tr("Lead Status", "Trạng thái")}
                value={getStatusLabel(lead.leadStatus, locale)}
              />
              <DetailField
                label={tr("Industry", "Ngành nghề")}
                value={lead.industry ? getIndustryLabel(lead.industry, locale) : null}
              />
              <DetailField
                label={tr("No. of Employees", "Số nhân viên")}
                value={
                  lead.noOfEmployees !== null
                    ? String(lead.noOfEmployees)
                    : null
                }
              />
              <DetailField
                label={tr("Annual Revenue", "Doanh thu hằng năm")}
                value={formatCurrency(lead.annualRevenue, currency)}
              />
              <DetailField
                label={tr("Rating", "Đánh giá")}
                value={getRatingLabel(lead.rating, locale)}
              />
              <DetailField
                label={tr("Email Opt Out", "Từ chối nhận email")}
                value={lead.emailOptOut ? tr("Yes", "Có") : tr("No", "Không")}
              />
              <DetailField
                label={tr("Skype ID", "Skype ID")}
                value={lead.skypeId}
              />
              <DetailField
                label={tr("Twitter", "Twitter")}
                value={lead.twitter}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Address", "Địa chỉ")}
            </h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label={tr("Country / Region", "Quốc gia / Khu vực")}
                value={lead.country}
              />
              <DetailField
                label={tr(
                  "Flat / House No. / Building / Apartment Name",
                  "Căn hộ / Số nhà / Tòa nhà",
                )}
                value={lead.building}
              />
              <DetailField
                label={tr("Street Address", "Địa chỉ đường phố")}
                value={lead.street}
              />
              <DetailField
                label={tr("City", "Thành phố")}
                value={lead.city}
              />
              <DetailField
                label={tr("State / Province", "Tỉnh / Bang")}
                value={lead.state}
              />
              <DetailField
                label={tr("Zip / Postal Code", "Mã bưu chính")}
                value={lead.zipCode}
              />
              <DetailField
                label={tr("Coordinates", "Tọa độ")}
                value={lead.coordinates}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Description Information", "Mô tả")}
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {lead.description ||
                tr("No description provided.", "Chưa có mô tả.")}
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

      {canDelete ? (
        <ConfirmDeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={tr(`Delete ${lead.fullName}?`, `Xóa ${lead.fullName}?`)}
          description={tr(
            "This permanently deletes this lead from the workspace.",
            "Thao tác này sẽ xóa vĩnh viễn khách hàng tiềm năng này khỏi không gian làm việc.",
          )}
          confirmLabel={tr("Delete Lead", "Xóa khách hàng tiềm năng")}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
