"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTenant } from "@/lib/tenant-context";
import { getLead } from "../leads.api";
import type { LeadRecord } from "../leads.types";
import { LeadForm } from "./lead-form";

export function EditLeadClient({ leadId }: { leadId: string }) {
  const { tenantSlug } = useTenant();
  const [lead, setLead] = useState<LeadRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        setError(err instanceof Error ? err.message : "Lead not found");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [leadId, tenantSlug]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading lead…</p>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Lead not found"}
        </p>
        <Link href="/leads" className="text-sm font-medium text-blue-700 hover:underline">
          ← Back to Leads
        </Link>
      </div>
    );
  }

  return <LeadForm mode="edit" initialLead={lead} />;
}
