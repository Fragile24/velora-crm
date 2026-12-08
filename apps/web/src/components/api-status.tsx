"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@ui-sdk/react/button";

interface HealthResponse {
  service: string;
  status: string;
  tenancy: string;
  database: "connected" | "disconnected";
  rlsEnforced: boolean | null;
  timestamp: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/api/health`, {
    cache: "no-store",
    signal,
  });
  if (!response.ok) {
    throw new Error(`API responded with ${response.status}`);
  }
  return (await response.json()) as HealthResponse;
}

export function ApiStatus() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    try {
      const data = await fetchHealth();
      setHealth(data);
      setError(null);
    } catch {
      setHealth(null);
      setError(`Unable to reach ${API_URL}/api/health`);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((data) => {
        setHealth(data);
        setError(null);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setHealth(null);
          setError(`Unable to reach ${API_URL}/api/health`);
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-neutral-200 p-6 dark:border-neutral-800">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
            Backend Connection
          </h2>
          <p className="mt-1 text-base font-semibold">
            {health
              ? `${health.service} (${health.status})`
              : error
                ? "API Offline"
                : "Checking API…"}
          </p>
        </div>
        <Button onClick={checkHealth} pendingAnnouncement="Checking API health">
          Refresh Status
        </Button>
      </div>

      <div className="flex flex-wrap gap-3 text-sm text-neutral-600 dark:text-neutral-300">
        <span className="rounded-md bg-neutral-100 px-2.5 py-1 dark:bg-neutral-900">
          API: {API_URL}
        </span>
        <span className="rounded-md bg-neutral-100 px-2.5 py-1 dark:bg-neutral-900">
          PostgreSQL: {health ? health.database : "unknown"}
        </span>
        <span className="rounded-md bg-neutral-100 px-2.5 py-1 dark:bg-neutral-900">
          RLS:{" "}
          {health?.rlsEnforced === true
            ? "enforced"
            : health?.rlsEnforced === false
              ? "bypassed"
              : "unknown"}
        </span>
      </div>

      {error ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {error} — run <code className="font-mono">bun run db:up</code> and{" "}
          <code className="font-mono">bun run dev</code> from the repo root.
        </p>
      ) : null}
    </div>
  );
}
