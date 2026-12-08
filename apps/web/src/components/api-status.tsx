"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@ui-sdk/react/button";

interface HealthResponse {
  service: string;
  status: string;
  database: "connected" | "disconnected";
  timestamp: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function ApiStatus() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    setError(null);
    try {
      const response = await fetch(`${API_URL}/api/health`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`API responded with ${response.status}`);
      }
      const data = (await response.json()) as HealthResponse;
      setHealth(data);
    } catch {
      setHealth(null);
      setError(`Unable to reach ${API_URL}/api/health`);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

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
      </div>

      {error ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {error} — run <code className="font-mono">npm run db:up</code> and{" "}
          <code className="font-mono">npm run dev</code> from the repo root.
        </p>
      ) : null}
    </div>
  );
}
