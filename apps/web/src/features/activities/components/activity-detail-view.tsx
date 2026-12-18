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
import { useEffect, useMemo, useState } from "react";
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
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { deleteActivity, getActivity } from "../activities.api";
import {
  formatActivityDate,
  getActivityPriorityLabel,
  getActivityStatusLabel,
  getCallDirectionLabel,
  getLocalizedActivityModuleConfig,
  PRIORITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from "../activities.constants";
import type { ActivityModuleType, ActivityRecord } from "../activities.types";

export function ActivityDetailView({
  moduleType,
  activityId,
}: {
  moduleType: ActivityModuleType;
  activityId: string;
}) {
  const router = useRouter();
  const { tenantSlug, can } = useTenant();
  const { t, tr, locale, formatDateTime } = useI18n();
  const canUpdate = can("activities:update");
  const canDelete = can("activities:delete");
  const config = useMemo(
    () => getLocalizedActivityModuleConfig(moduleType, locale),
    [moduleType, locale],
  );
  const timelineEntityLabel = t(
    moduleType === "TASK"
      ? "timeline.entity.task"
      : moduleType === "MEETING"
        ? "timeline.entity.meeting"
        : "timeline.entity.call",
  );
  const [activity, setActivity] = useState<ActivityRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getActivity(moduleType, activityId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setActivity(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "__record_not_found__",
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activityId, moduleType, tenantSlug]);

  const handleDelete = async () => {
    if (!activity) return;
    await deleteActivity(moduleType, activity.id, tenantSlug);
    toast.success(
      tr(`Deleted ${activity.subject}`, `Đã xóa ${activity.subject}`),
    );
    router.push(config.basePath);
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">
          {tr("Loading details…", "Đang tải chi tiết…")}
        </p>
      </div>
    );
  }

  if (error || !activity) {
    const resolvedError =
      !error || error === "__record_not_found__"
        ? tr("Record not found", "Không tìm thấy bản ghi")
        : error;
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {resolvedError}
        </p>
        <Link
          href={config.basePath}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← {tr(`Back to ${config.plural}`, `Quay lại ${config.plural.toLowerCase()}`)}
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
              href={config.basePath}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {tr(
                  `Back to ${config.plural}`,
                  `Quay lại ${config.plural.toLowerCase()}`,
                )}
              </span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className={CRM_FORM_TITLE_CLASS}>{activity.subject}</h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[activity.status]}`}
                >
                  {getActivityStatusLabel(activity.status, locale)}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${PRIORITY_BADGE_CLASSES[activity.priority]}`}
                >
                  {getActivityPriorityLabel(activity.priority, locale)}
                </span>
              </div>
              <p className={CRM_FORM_SUBTITLE_CLASS}>
                {[activity.accountName, activity.contactName, activity.dealTitle]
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
                render={
                  <Link href={`${config.basePath}/${activity.id}/edit`} />
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                <PencilIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {tr(
                    `Edit ${config.singular}`,
                    `Chỉnh sửa ${config.singular.toLowerCase()}`,
                  )}
                </span>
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
            <RecordTimeline
              entityType="ACTIVITY"
              entityId={activity.id}
              entityLabel={timelineEntityLabel}
            />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr(
                `${config.singular} Information`,
                `Thông tin ${config.singular.toLowerCase()}`,
              )}
            </h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label={tr("Assigned To", "Người phụ trách")}
                value={
                  activity.owner?.name ?? tr("Unassigned", "Chưa phân công")
                }
              />
              <DetailField
                label={config.subjectLabel}
                value={activity.subject}
              />
              <DetailField
                label={tr("Account", "Công ty")}
                value={activity.accountName}
              />
              <DetailField
                label={tr("Contact", "Liên hệ")}
                value={activity.contactName}
              />
              <DetailField
                label={tr("Deal", "Cơ hội")}
                value={activity.dealTitle}
              />
              <DetailField
                label={tr("Status", "Trạng thái")}
                value={getActivityStatusLabel(activity.status, locale)}
              />
              <DetailField
                label={tr("Priority", "Mức ưu tiên")}
                value={getActivityPriorityLabel(activity.priority, locale)}
              />
              {moduleType === "TASK" ? (
                <DetailField
                  label={tr("Due Date", "Hạn hoàn thành")}
                  value={activity.dueAt ? formatActivityDate(activity.dueAt, locale) : "-"}
                />
              ) : null}
              {moduleType === "MEETING" ? (
                <>
                  <DetailField
                    label={tr("Start", "Bắt đầu")}
                    value={
                      activity.startAt ? formatDateTime(activity.startAt) : "—"
                    }
                  />
                  <DetailField
                    label={tr("End", "Kết thúc")}
                    value={
                      activity.endAt ? formatDateTime(activity.endAt) : "—"
                    }
                  />
                  <DetailField
                    label={tr("Location", "Địa điểm")}
                    value={activity.location}
                  />
                </>
              ) : null}
              {moduleType === "CALL" ? (
                <>
                  <DetailField
                    label={tr("Call Start", "Thời điểm gọi")}
                    value={
                      activity.startAt ? formatDateTime(activity.startAt) : "—"
                    }
                  />
                  <DetailField
                    label={tr("Duration", "Thời lượng")}
                    value={
                      activity.durationMinutes !== null
                        ? tr(
                            `${activity.durationMinutes} minutes`,
                            `${activity.durationMinutes} phút`,
                          )
                        : null
                    }
                  />
                  <DetailField
                    label={tr("Call Direction", "Hướng gọi")}
                    value={getCallDirectionLabel(
                      activity.callDirection,
                      locale,
                    )}
                  />
                  <DetailField
                    label={tr("Call Result", "Kết quả cuộc gọi")}
                    value={activity.callResult}
                  />
                </>
              ) : null}
              <DetailField
                label={tr("Created", "Ngày tạo")}
                value={formatDateTime(activity.createdAt)}
              />
              <DetailField
                label={tr("Last Updated", "Cập nhật lần cuối")}
                value={formatDateTime(activity.updatedAt)}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {tr("Description Information", "Thông tin mô tả")}
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {activity.body ||
                tr("No description provided.", "Chưa có mô tả.")}
            </p>
          </section>

          <NotesSection
            key={activity.id}
            entityType="ACTIVITY"
            entityId={activity.id}
          />
          <DocumentsSection
            key={`documents-${activity.id}`}
            entityType="ACTIVITY"
            entityId={activity.id}
          />
        </DetailTabs>
      </div>

      {canDelete ? (
        <ConfirmDeleteDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={tr(`Delete ${activity.subject}?`, `Xóa ${activity.subject}?`)}
          description={tr(
            `This permanently deletes this ${config.singular.toLowerCase()} from the workspace.`,
            `Thao tác này sẽ xóa vĩnh viễn ${config.singular.toLowerCase()} này khỏi không gian làm việc.`,
          )}
          confirmLabel={tr(
            `Delete ${config.singular}`,
            `Xóa ${config.singular.toLowerCase()}`,
          )}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
