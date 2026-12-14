"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { getContact } from "../contacts.api";
import type { ContactRecord } from "../contacts.types";
import { ContactForm } from "./contact-form";

export function EditContactClient({ contactId }: { contactId: string }) {
  const { tenantSlug } = useTenant();
  const { tr } = useI18n();
  const [contact, setContact] = useState<ContactRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getContact(contactId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setContact(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : tr("Contact not found", "Không tìm thấy liên hệ"),
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [contactId, tenantSlug, tr]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">
          {tr("Loading contact…", "Đang tải thông tin liên hệ…")}
        </p>
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? tr("Contact not found", "Không tìm thấy liên hệ")}
        </p>
        <Link
          href="/contacts"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← {tr("Back to Contacts", "Quay lại danh sách liên hệ")}
        </Link>
      </div>
    );
  }

  return <ContactForm mode="edit" initialContact={contact} />;
}
