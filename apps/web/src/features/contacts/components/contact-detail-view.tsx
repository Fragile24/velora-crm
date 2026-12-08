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
import { CrmAvatar } from "@/components/crm/crm-avatar";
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
import { useTenant } from "@/lib/tenant-context";
import { deleteContact, getContact } from "../contacts.api";
import {
  getStatusLabel,
  STATUS_BADGE_CLASSES,
} from "../contacts.constants";
import type { ContactRecord } from "../contacts.types";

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
      <div className={CRM_FORM_BODY_CLASS}>
        <p className="text-sm text-slate-500">Loading contact details…</p>
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className={`${CRM_FORM_BODY_CLASS} space-y-4`}>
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
    <div className="flex flex-1 flex-col">
      <div className={`${CRM_FORM_BAR_CLASS} no-print`}>
        <div className={CRM_FORM_BAR_INNER_CLASS}>
          <div className="min-w-0 space-y-1">
            <Link
              href="/contacts"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Contacts</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <CrmAvatar
                src={contact.avatarUrl}
                name={contact.fullName}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className={CRM_FORM_TITLE_CLASS}>{contact.fullName}</h1>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[contact.status]}`}
                  >
                    {getStatusLabel(contact.status)}
                  </span>
                </div>
                <p className={CRM_FORM_SUBTITLE_CLASS}>
                  {[contact.title, contact.accountName]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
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
      </div>

      <div className={CRM_FORM_BODY_CLASS}>
        <DetailTabs
          timeline={
            <RecordTimeline entityType="CONTACT" entityId={contact.id} />
          }
        >
          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>Contact Information</h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField
                label="Contact Owner"
                value={contact.owner?.name ?? "Unassigned"}
              />
              <DetailField label="First Name" value={contact.firstName} />
              <DetailField label="Last Name" value={contact.lastName} />
              <DetailField label="Account" value={contact.accountName} />
              <DetailField label="Title" value={contact.title} />
              <DetailField label="Department" value={contact.department} />
              <DetailField label="Email" value={contact.email} />
              <DetailField
                label="Secondary Email"
                value={contact.secondaryEmail}
              />
              <DetailField label="Phone" value={contact.phone} />
              <DetailField label="Mobile" value={contact.mobile} />
              <DetailField label="Fax" value={contact.fax} />
              <DetailField label="Website" value={contact.website} />
              <DetailField
                label="Contact Status"
                value={getStatusLabel(contact.status)}
              />
              <DetailField
                label="Email Opt Out"
                value={contact.emailOptOut ? "Yes" : "No"}
              />
              <DetailField label="Skype ID" value={contact.skypeId} />
              <DetailField label="Twitter" value={contact.twitter} />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>Address</h2>
            <dl className={CRM_FORM_GRID_CLASS}>
              <DetailField label="Country / Region" value={contact.country} />
              <DetailField
                label="Flat / House No. / Building / Apartment Name"
                value={contact.building}
              />
              <DetailField label="Street Address" value={contact.street} />
              <DetailField label="City" value={contact.city} />
              <DetailField label="State / Province" value={contact.state} />
              <DetailField label="Zip / Postal Code" value={contact.zipCode} />
              <DetailField label="Coordinates" value={contact.coordinates} />
            </dl>
          </section>

          <section className={CRM_FORM_SECTION_CLASS}>
            <h2 className={CRM_FORM_LEGEND_CLASS}>
              Description Information
            </h2>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-700">
              {contact.description || "No description provided."}
            </p>
          </section>

          <NotesSection
            key={contact.id}
            entityType="CONTACT"
            entityId={contact.id}
          />
          <DocumentsSection
            key={`documents-${contact.id}`}
            entityType="CONTACT"
            entityId={contact.id}
          />
        </DetailTabs>
      </div>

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
