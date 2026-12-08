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
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading details…</p>
      </div>
    );
  }

  if (error || !activity) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href={config.basePath}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to {config.plural}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {activity.subject}
            </h1>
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
          <p className="text-sm text-slate-600">
            {[activity.accountName, activity.contactName, activity.dealTitle]
              .filter(Boolean)
              .join(" · ")}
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

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          {config.singular} Information
        </h2>
        <div className="grid gap-x-10 md:grid-cols-2">
          <dl>
            <DetailItem
              label="Assigned To"
              value={activity.owner?.name ?? "Unassigned"}
            />
            <DetailItem label={config.subjectLabel} value={activity.subject} />
            <DetailItem label="Account" value={activity.accountName} />
            <DetailItem label="Contact" value={activity.contactName} />
            <DetailItem label="Deal" value={activity.dealTitle} />
            <DetailItem
              label="Status"
              value={getActivityStatusLabel(activity.status)}
            />
            <DetailItem
              label="Priority"
              value={getActivityPriorityLabel(activity.priority)}
            />
          </dl>
          <dl>
            {moduleType === "TASK" ? (
              <DetailItem
                label="Due Date"
                value={formatActivityDate(activity.dueAt)}
              />
            ) : null}
            {moduleType === "MEETING" ? (
              <>
                <DetailItem
                  label="Start"
                  value={formatActivityDateTime(activity.startAt)}
                />
                <DetailItem
                  label="End"
                  value={formatActivityDateTime(activity.endAt)}
                />
                <DetailItem label="Location" value={activity.location} />
              </>
            ) : null}
            {moduleType === "CALL" ? (
              <>
                <DetailItem
                  label="Call Start"
                  value={formatActivityDateTime(activity.startAt)}
                />
                <DetailItem
                  label="Duration"
                  value={
                    activity.durationMinutes !== null
                      ? `${activity.durationMinutes} minutes`
                      : null
                  }
                />
                <DetailItem
                  label="Call Direction"
                  value={getCallDirectionLabel(activity.callDirection)}
                />
                <DetailItem label="Call Result" value={activity.callResult} />
              </>
            ) : null}
            <DetailItem
              label="Created"
              value={new Date(activity.createdAt).toLocaleString()}
            />
            <DetailItem
              label="Last Updated"
              value={new Date(activity.updatedAt).toLocaleString()}
            />
          </dl>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">
          Description Information
        </h2>
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {activity.body || "No description provided."}
        </p>
      </section>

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
