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
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { deleteActivity, getActivity } from "../activities.api";
import {
  ACTIVITY_MODULE_CONFIG,
  formatActivityDate,
  formatActivityDateTime,
  getActivityPriorityLabel,
  getActivityStatusLabel,
  getCallDirectionLabel,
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
  const config = ACTIVITY_MODULE_CONFIG[moduleType];
  const router = useRouter();
  const { tenantSlug } = useTenant();
  const { t } = useI18n();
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
        setError(err instanceof Error ? err.message : "Record not found");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activityId, moduleType, tenantSlug]);

  const handleDelete = async () => {
    if (!activity) return;
    await deleteActivity(moduleType, activity.id, tenantSlug);
    toast.success(`Deleted ${activity.subject}`);
    router.push(config.basePath);
  };

  if (loading) {
    return (
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">Loading details…</p>
      </div>
    );
  }

  if (error || !activity) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Record not found"}
        </p>
        <Link
          href={config.basePath}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to {config.plural}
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
              <span>Back to {config.plural}</span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className={CRM_FORM_TITLE_CLASS}>{activity.subject}</h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[activity.status]}`}
                >
                  {getActivityStatusLabel(activity.status)}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${PRIORITY_BADGE_CLASSES[activity.priority]}`}
                >
                  {getActivityPriorityLabel(activity.priority)}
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
              <span>Print</span>
            </Button>
            <Button
              render={
                <Link href={`${config.basePath}/${activity.id}/edit`} />
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              <PencilIcon className="h-4 w-4" aria-hidden="true" />
              <span>Edit {config.singular}</span>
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
            <RecordTimeline
              entityType="ACTIVITY"
              entityId={activity.id}
              entityLabel={timelineEntityLabel}
            />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              {config.singular} Information
            </h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label="Assigned To"
                value={activity.owner?.name ?? "Unassigned"}
              />
              <DetailField
                label={config.subjectLabel}
                value={activity.subject}
              />
              <DetailField label="Account" value={activity.accountName} />
              <DetailField label="Contact" value={activity.contactName} />
              <DetailField label="Deal" value={activity.dealTitle} />
              <DetailField
                label="Status"
                value={getActivityStatusLabel(activity.status)}
              />
              <DetailField
                label="Priority"
                value={getActivityPriorityLabel(activity.priority)}
              />
              {moduleType === "TASK" ? (
                <DetailField
                  label="Due Date"
                  value={formatActivityDate(activity.dueAt)}
                />
              ) : null}
              {moduleType === "MEETING" ? (
                <>
                  <DetailField
                    label="Start"
                    value={formatActivityDateTime(activity.startAt)}
                  />
                  <DetailField
                    label="End"
                    value={formatActivityDateTime(activity.endAt)}
                  />
                  <DetailField label="Location" value={activity.location} />
                </>
              ) : null}
              {moduleType === "CALL" ? (
                <>
                  <DetailField
                    label="Call Start"
                    value={formatActivityDateTime(activity.startAt)}
                  />
                  <DetailField
                    label="Duration"
                    value={
                      activity.durationMinutes !== null
                        ? `${activity.durationMinutes} minutes`
                        : null
                    }
                  />
                  <DetailField
                    label="Call Direction"
                    value={getCallDirectionLabel(activity.callDirection)}
                  />
                  <DetailField
                    label="Call Result"
                    value={activity.callResult}
                  />
                </>
              ) : null}
              <DetailField
                label="Created"
                value={new Date(activity.createdAt).toLocaleString()}
              />
              <DetailField
                label="Last Updated"
                value={new Date(activity.updatedAt).toLocaleString()}
              />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              Description Information
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {activity.body || "No description provided."}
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

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${activity.subject}?`}
        description={`This permanently deletes this ${config.singular.toLowerCase()} from the workspace.`}
        confirmLabel={`Delete ${config.singular}`}
        onConfirm={handleDelete}
      />
    </div>
  );
}
