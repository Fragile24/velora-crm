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
import { deleteAccount, getAccount } from "../accounts.api";
import {
  formatAccountRevenue,
  getAccountTypeLabel,
  getIndustryLabel,
  TYPE_BADGE_CLASSES,
} from "../accounts.constants";
import type { AccountRecord } from "../accounts.types";

export function AccountDetailView({ accountId }: { accountId: string }) {
  const router = useRouter();
  const { tenantSlug, can } = useTenant();
  const { tr, locale, formatDateTime, currency } = useI18n();
  const canUpdate = can("accounts:update");
  const canDelete = can("accounts:delete");
  const numberLocale = locale === "vi" ? "vi-VN" : "en-US";
  const [account, setAccount] = useState<AccountRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getAccount(accountId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setAccount(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error && err.message ? err.message : "__not_found__",
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accountId, tenantSlug]);

  const handleDelete = async () => {
    if (!account) return;
    await deleteAccount(account.id, tenantSlug);
    toast.success(
      tr(`Deleted account ${account.name}`, `Đã xóa công ty ${account.name}`),
    );
    router.push("/accounts");
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">
          {tr("Loading account details…", "Đang tải thông tin công ty…")}
        </p>
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {error && error !== "__not_found__"
            ? error
            : tr("Account not found", "Không tìm thấy công ty")}
        </p>
        <Link
          href="/accounts"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {tr("← Back to Accounts", "← Quay lại danh sách công ty")}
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
              href="/accounts"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tr("Back to Accounts", "Quay lại danh sách công ty")}</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <CrmAvatar
                src={account.avatarUrl}
                name={account.name}
                kind="organization"
                shape="square"
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className={CRM_FORM_TITLE_CLASS}>{account.name}</h1>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[account.type]}`}
                  >
                    {getAccountTypeLabel(account.type, locale)}
                  </span>
                </div>
                <p className={CRM_FORM_SUBTITLE_CLASS}>
                  {[
                    account.domain,
                    account.industry
                      ? getIndustryLabel(account.industry, locale)
                      : null,
                  ]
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
                render={<Link href={`/accounts/${account.id}/edit`} />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
                <span>{tr("Edit Account", "Chỉnh sửa")}</span>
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
            <RecordTimeline entityType="ACCOUNT" entityId={account.id} />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Account Information", "Thông tin công ty")}
            </h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label={tr("Account Owner", "Người phụ trách")}
                value={account.owner?.name ?? tr("Unassigned", "Chưa phân công")}
              />
              <DetailField
                label={tr("Account Name", "Tên công ty")}
                value={account.name}
              />
              <DetailField
                label={tr("Domain", "Tên miền")}
                value={account.domain}
              />
              <DetailField
                label={tr("Type", "Loại")}
                value={getAccountTypeLabel(account.type, locale)}
              />
              <DetailField
                label={tr("Industry", "Ngành nghề")}
                value={
                  account.industry
                    ? getIndustryLabel(account.industry, locale)
                    : null
                }
              />
              <DetailField
                label={tr("Email", "Email")}
                value={account.email}
              />
              <DetailField
                label={tr("Phone", "Điện thoại")}
                value={account.phone}
              />
              <DetailField label={tr("Fax", "Fax")} value={account.fax} />
              <DetailField
                label={tr("Website", "Website")}
                value={account.website}
              />
              <DetailField
                label={tr("No. of Employees", "Số nhân viên")}
                value={
                  account.noOfEmployees !== null
                    ? account.noOfEmployees.toLocaleString(numberLocale)
                    : null
                }
              />
              <DetailField
                label={tr("Annual Revenue", "Doanh thu năm")}
                value={formatAccountRevenue(account.annualRevenue, locale, currency)}
              />
              <DetailField
                label={tr("Contacts", "Liên hệ")}
                value={String(account.contactCount)}
              />
              <DetailField
                label={tr("Deals", "Cơ hội")}
                value={String(account.dealCount)}
              />
              <DetailField
                label={tr("Created", "Ngày tạo")}
                value={formatDateTime(account.createdAt)}
              />
              <DetailField
                label={tr("Last Updated", "Cập nhật gần nhất")}
                value={formatDateTime(account.updatedAt)}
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
                value={account.country}
              />
              <DetailField
                label={tr(
                  "Flat / House No. / Building / Apartment Name",
                  "Số nhà / Căn hộ / Tòa nhà",
                )}
                value={account.building}
              />
              <DetailField
                label={tr("Street Address", "Đường / Phố")}
                value={account.street}
              />
              <DetailField
                label={tr("City", "Thành phố")}
                value={account.city}
              />
              <DetailField
                label={tr("State / Province", "Tỉnh / Bang")}
                value={account.state}
              />
              <DetailField
                label={tr("Zip / Postal Code", "Mã bưu chính")}
                value={account.zipCode}
              />
              <DetailField
                label={tr("Coordinates", "Tọa độ")}
                value={account.coordinates}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Description Information", "Thông tin mô tả")}
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {account.description ||
                tr("No description provided.", "Chưa có mô tả.")}
            </p>
          </section>

          <NotesSection
            key={account.id}
            entityType="ACCOUNT"
            entityId={account.id}
          />
          <DocumentsSection
            key={`documents-${account.id}`}
            entityType="ACCOUNT"
            entityId={account.id}
          />
        </DetailTabs>
      </div>

      {canDelete ? (
        <ConfirmDeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={tr(`Delete ${account.name}?`, `Xóa ${account.name}?`)}
          description={tr(
            "This permanently deletes this account. Its contacts and deals stay, but will no longer be linked to an account.",
            "Thao tác này sẽ xóa vĩnh viễn công ty này. Các liên hệ và cơ hội liên quan vẫn được giữ lại nhưng sẽ không còn liên kết với công ty.",
          )}
          confirmLabel={tr("Delete Account", "Xóa công ty")}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
