"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { getActivity } from "../activities.api";
import { getLocalizedActivityModuleConfig } from "../activities.constants";
import type { ActivityModuleType, ActivityRecord } from "../activities.types";
import { ActivityForm } from "./activity-form";

export function EditActivityClient({
  moduleType,
  activityId,
}: {
  moduleType: ActivityModuleType;
  activityId: string;
}) {
  const { tenantSlug } = useTenant();
  const { tr, locale } = useI18n();
  const config = useMemo(
    () => getLocalizedActivityModuleConfig(moduleType, locale),
    [moduleType, locale],
  );
  const [activity, setActivity] = useState<ActivityRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">
          {tr("Loading record…", "Đang tải bản ghi…")}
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
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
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
    <ActivityForm
      moduleType={moduleType}
      mode="edit"
      initialActivity={activity}
    />
  );
}
