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
import { deleteContact, getContact } from "../contacts.api";
import {
  getStatusLabel,
  STATUS_BADGE_CLASSES,
} from "../contacts.constants";
import type { ContactRecord } from "../contacts.types";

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

export function ContactDetailView({ contactId }: { contactId: string }) {
  const router = useRouter();
  const { tenantSlug } = useTenant();
  const [contact, setContact] = useState<ContactRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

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
        setError(err instanceof Error ? err.message : "Contact not found");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [contactId, tenantSlug]);

  const handleDelete = async () => {
    if (!contact) return;
    await deleteContact(contact.id, tenantSlug);
    toast.success(`Deleted contact ${contact.fullName}`);
    router.push("/contacts");
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading contact details…</p>
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Contact not found"}
        </p>
        <Link
          href="/contacts"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Contacts
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/contacts"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Contacts</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {contact.fullName}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[contact.status]}`}
            >
              {getStatusLabel(contact.status)}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            {[contact.title, contact.companyName].filter(Boolean).join(" · ")}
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
            render={<Link href={`/contacts/${contact.id}/edit`} />}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <PencilIcon className="h-4 w-4" aria-hidden="true" />
            <span>Edit Contact</span>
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
          Contact Information
        </h2>
        <div className="grid gap-x-10 md:grid-cols-2">
          <dl>
            <DetailItem
              label="Contact Owner"
              value={contact.owner?.name ?? "Unassigned"}
            />
            <DetailItem label="First Name" value={contact.firstName} />
            <DetailItem label="Last Name" value={contact.lastName} />
            <DetailItem label="Title" value={contact.title} />
            <DetailItem label="Department" value={contact.department} />
            <DetailItem label="Email" value={contact.email} />
            <DetailItem
              label="Secondary Email"
              value={contact.secondaryEmail}
            />
            <DetailItem
              label="Email Opt Out"
              value={contact.emailOptOut ? "Yes" : "No"}
            />
          </dl>
          <dl>
            <DetailItem label="Company" value={contact.companyName} />
            <DetailItem label="Phone" value={contact.phone} />
            <DetailItem label="Mobile" value={contact.mobile} />
            <DetailItem label="Fax" value={contact.fax} />
            <DetailItem label="Website" value={contact.website} />
            <DetailItem
              label="Contact Status"
              value={getStatusLabel(contact.status)}
            />
            <DetailItem label="Skype ID" value={contact.skypeId} />
            <DetailItem label="Twitter" value={contact.twitter} />
          </dl>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Address</h2>
        <dl className="grid gap-x-10 md:grid-cols-2">
          <DetailItem label="Country / Region" value={contact.country} />
          <DetailItem
            label="Flat / House No. / Building / Apartment Name"
            value={contact.building}
          />
          <DetailItem label="Street Address" value={contact.street} />
          <DetailItem label="City" value={contact.city} />
          <DetailItem label="State / Province" value={contact.state} />
          <DetailItem label="Zip / Postal Code" value={contact.zipCode} />
          <DetailItem label="Coordinates" value={contact.coordinates} />
        </dl>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">
          Description Information
        </h2>
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {contact.description || "No description provided."}
        </p>
      </section>

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${contact.fullName}?`}
        description="This permanently deletes this contact from the workspace."
        confirmLabel="Delete Contact"
        onConfirm={handleDelete}
      />
    </div>
  );
}
