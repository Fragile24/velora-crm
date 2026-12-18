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
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { deleteContact, getContact } from "../contacts.api";
import {
  getDepartmentLabel,
  getStatusLabel,
  STATUS_BADGE_CLASSES,
} from "../contacts.constants";
import type { ContactRecord } from "../contacts.types";

export function ContactDetailView({ contactId }: { contactId: string }) {
  const router = useRouter();
  const { tenantSlug, can } = useTenant();
  const { tr, locale } = useI18n();
  const canUpdate = can("contacts:update");
  const canDelete = can("contacts:delete");
  const [contact, setContact] = useState<ContactRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getContact(contactId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setContact(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : tr("Contact not found", "Không tìm thấy liên hệ"),
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [contactId, tenantSlug, tr]);

  const handleDelete = async () => {
    if (!contact) return;
    await deleteContact(contact.id, tenantSlug);
    toast.success(
      tr(
        `Deleted contact ${contact.fullName}`,
        `Đã xóa liên hệ ${contact.fullName}`,
      ),
    );
    router.push("/contacts");
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">
          {tr("Loading contact details…", "Đang tải chi tiết liên hệ…")}
        </p>
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {error ?? tr("Contact not found", "Không tìm thấy liên hệ")}
        </p>
        <Link
          href="/contacts"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← {tr("Back to Contacts", "Quay lại danh sách liên hệ")}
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
              href="/contacts"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tr("Back to Contacts", "Quay lại danh sách liên hệ")}</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <CrmAvatar
                src={contact.avatarUrl}
                name={contact.fullName}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className={CRM_FORM_TITLE_CLASS}>{contact.fullName}</h1>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[contact.status]}`}
                  >
                    {getStatusLabel(contact.status, locale)}
                  </span>
                </div>
                <p className={CRM_FORM_SUBTITLE_CLASS}>
                  {[contact.title, contact.accountName]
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
              <span>{tr("Print", "In")}</span>
            </Button>
            {canUpdate ? (
              <Button
                render={<Link href={`/contacts/${contact.id}/edit`} />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
                <span>{tr("Edit Contact", "Chỉnh sửa liên hệ")}</span>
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
            <RecordTimeline entityType="CONTACT" entityId={contact.id} />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Contact Information", "Thông tin liên hệ")}
            </h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label={tr("Contact Owner", "Người phụ trách")}
                value={contact.owner?.name ?? tr("Unassigned", "Chưa phân công")}
              />
              <DetailField
                label={tr("First Name", "Tên")}
                value={contact.firstName}
              />
              <DetailField
                label={tr("Last Name", "Họ")}
                value={contact.lastName}
              />
              <DetailField
                label={tr("Account", "Công ty")}
                value={contact.accountName}
              />
              <DetailField
                label={tr("Title", "Chức danh")}
                value={contact.title}
              />
              <DetailField
                label={tr("Department", "Phòng ban")}
                value={
                  contact.department
                    ? getDepartmentLabel(contact.department, locale)
                    : contact.department
                }
              />
              <DetailField
                label={tr("Email", "Email")}
                value={contact.email}
              />
              <DetailField
                label={tr("Secondary Email", "Email phụ")}
                value={contact.secondaryEmail}
              />
              <DetailField
                label={tr("Phone", "Điện thoại")}
                value={contact.phone}
              />
              <DetailField
                label={tr("Mobile", "Di động")}
                value={contact.mobile}
              />
              <DetailField label={tr("Fax", "Fax")} value={contact.fax} />
              <DetailField
                label={tr("Website", "Trang web")}
                value={contact.website}
              />
              <DetailField
                label={tr("Contact Status", "Trạng thái liên hệ")}
                value={getStatusLabel(contact.status, locale)}
              />
              <DetailField
                label={tr("Email Opt Out", "Từ chối nhận email")}
                value={contact.emailOptOut ? tr("Yes", "Có") : tr("No", "Không")}
              />
              <DetailField
                label={tr("Skype ID", "Skype ID")}
                value={contact.skypeId}
              />
              <DetailField
                label={tr("Twitter", "Twitter")}
                value={contact.twitter}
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
                value={contact.country}
              />
              <DetailField
                label={tr(
                  "Flat / House No. / Building / Apartment Name",
                  "Số nhà / Tòa nhà / Căn hộ",
                )}
                value={contact.building}
              />
              <DetailField
                label={tr("Street Address", "Địa chỉ đường")}
                value={contact.street}
              />
              <DetailField
                label={tr("City", "Thành phố")}
                value={contact.city}
              />
              <DetailField
                label={tr("State / Province", "Tỉnh / Bang")}
                value={contact.state}
              />
              <DetailField
                label={tr("Zip / Postal Code", "Mã bưu chính")}
                value={contact.zipCode}
              />
              <DetailField
                label={tr("Coordinates", "Tọa độ")}
                value={contact.coordinates}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Description Information", "Thông tin mô tả")}
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {contact.description ||
                tr("No description provided.", "Chưa có mô tả.")}
            </p>
          </section>

          <NotesSection
            key={contact.id}
            entityType="CONTACT"
            entityId={contact.id}
          />
          <DocumentsSection
            key={`documents-${contact.id}`}
            entityType="CONTACT"
            entityId={contact.id}
          />
        </DetailTabs>
      </div>

      {canDelete ? (
        <ConfirmDeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={tr(`Delete ${contact.fullName}?`, `Xóa ${contact.fullName}?`)}
          description={tr(
            "This permanently deletes this contact from the workspace.",
            "Thao tác này sẽ xóa vĩnh viễn liên hệ này khỏi không gian làm việc.",
          )}
          confirmLabel={tr("Delete Contact", "Xóa liên hệ")}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
