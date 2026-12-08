"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTenant } from "@/lib/tenant-context";
import { getCompany } from "../companies.api";
import type { CompanyRecord } from "../companies.types";
import { CompanyForm } from "./company-form";

export function EditCompanyClient({ companyId }: { companyId: string }) {
  const { tenantSlug } = useTenant();
  const [company, setCompany] = useState<CompanyRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCompany(companyId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setCompany(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Company not found");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [companyId, tenantSlug]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading company…</p>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Company not found"}
        </p>
        <Link
          href="/companies"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Companies
        </Link>
      </div>
    );
  }

  return <CompanyForm mode="edit" initialCompany={company} />;
}
