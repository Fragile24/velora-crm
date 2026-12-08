"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTenant } from "@/lib/tenant-context";
import { getActivity } from "../activities.api";
import { ACTIVITY_MODULE_CONFIG } from "../activities.constants";
import type { ActivityModuleType, ActivityRecord } from "../activities.types";
import { ActivityForm } from "./activity-form";

export function EditActivityClient({
  moduleType,
  activityId,
}: {
  moduleType: ActivityModuleType;
  activityId: string;
}) {
  const config = ACTIVITY_MODULE_CONFIG[moduleType];
  const { tenantSlug } = useTenant();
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
        setError(err instanceof Error ? err.message : "Record not found");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activityId, moduleType, tenantSlug]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading record…</p>
      </div>
    );
  }

  if (error || !activity) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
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
    <ActivityForm
      moduleType={moduleType}
      mode="edit"
      initialActivity={activity}
    />
  );
}
