"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { PlusIcon, UnlinkIcon, UsersRoundIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CrmAvatar } from "@/components/crm/crm-avatar";
import { CRM_FORM_SECTION_CLASS } from "@/components/crm/form-styles";
import {
  getStatusLabel,
  STATUS_BADGE_CLASSES,
} from "@/features/leads/leads.constants";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  linkLeadToCampaign,
  linkLeadToDeal,
  listCampaignLeads,
  listDealLeads,
  listLeadLinkOptions,
  unlinkLeadFromCampaign,
  unlinkLeadFromDeal,
} from "../record-links.api";
import type { LinkedLead, RecordLinkOption } from "../record-links.types";
import { LinkPickerDialog } from "./link-picker-dialog";

export function LinkedLeadsSection({
  mode,
  sourceId,
}: {
  mode: "campaign" | "deal";
  sourceId: string;
}) {
  const { tenantSlug, can } = useTenant();
  const { tr, locale } = useI18n();
  const canRead = can("leads:read");
  const canManage =
    mode === "campaign" ? can("campaigns:update") : can("deals:update");

  const [leads, setLeads] = useState<LinkedLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [options, setOptions] = useState<RecordLinkOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  useEffect(() => {
    if (!canRead) return;

    let active = true;
    const controller = new AbortController();
    const request =
      mode === "campaign"
        ? listCampaignLeads(sourceId, tenantSlug, controller.signal)
        : listDealLeads(sourceId, tenantSlug, controller.signal);

    request
      .then((data) => {
        if (!active) return;
        setLeads(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "__load_error__");
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [canRead, mode, refreshTick, sourceId, tenantSlug]);

  const openPicker = async () => {
    setPickerOpen(true);
    setOptionsLoading(true);
    setOptionsError(null);
    try {
      setOptions(await listLeadLinkOptions(tenantSlug));
    } catch (err) {
      setOptionsError(
        err instanceof Error
          ? err.message
          : tr("Failed to load leads", "Không thể tải danh sách khách hàng tiềm năng"),
      );
    } finally {
      setOptionsLoading(false);
    }
  };

  const handleLink = async (leadId: string) => {
    if (mode === "campaign") {
      await linkLeadToCampaign(sourceId, leadId, tenantSlug);
    } else {
      await linkLeadToDeal(sourceId, leadId, tenantSlug);
    }
    toast.success(tr("Lead linked", "Đã liên kết khách hàng tiềm năng"));
    setRefreshTick((tick) => tick + 1);
  };

  const handleUnlink = async (lead: LinkedLead) => {
    setUnlinkingId(lead.id);
    try {
      if (mode === "campaign") {
        await unlinkLeadFromCampaign(sourceId, lead.id, tenantSlug);
      } else {
        await unlinkLeadFromDeal(sourceId, lead.id, tenantSlug);
      }
      setLeads((current) => current.filter((item) => item.id !== lead.id));
      toast.success(
        tr("Lead unlinked", "Đã hủy liên kết khách hàng tiềm năng"),
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to unlink lead", "Không thể hủy liên kết khách hàng tiềm năng"),
      );
    } finally {
      setUnlinkingId(null);
    }
  };

  if (!canRead) {
    return null;
  }

  const entityLabel =
    mode === "campaign"
      ? tr("campaign", "chiến dịch")
      : tr("deal", "cơ hội");

  return (
    <section className={CRM_FORM_SECTION_CLASS}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900">
            <UsersRoundIcon
              className="h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <span>{tr("Leads", "Khách hàng tiềm năng")}</span>
            {leads.length > 0 ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {leads.length}
              </span>
            ) : null}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {tr(
              `Leads linked to this ${entityLabel}.`,
              `Khách hàng tiềm năng liên kết với ${entityLabel} này.`,
            )}
          </p>
        </div>

        {canManage ? (
          <Button
            onClick={openPicker}
            className="no-print inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            <span>{tr("Link lead", "Liên kết khách hàng")}</span>
          </Button>
        ) : null}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">
          {tr("Loading leads…", "Đang tải khách hàng tiềm năng…")}
        </p>
      ) : error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-red-600">
            {error === "__load_error__"
              ? tr(
                  "Failed to load linked leads",
                  "Không thể tải các khách hàng tiềm năng đã liên kết",
                )
              : error}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshTick((tick) => tick + 1);
            }}
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            {tr("Try again", "Thử lại")}
          </button>
        </div>
      ) : leads.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-sm text-slate-500">
          {tr("No leads linked yet.", "Chưa có khách hàng tiềm năng nào được liên kết.")}
        </p>
      ) : (
        <ul className="space-y-2">
          {leads.map((lead) => (
            <li
              key={lead.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CrmAvatar
                  src={lead.avatarUrl}
                  name={lead.fullName}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/leads/${lead.id}`}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      {lead.fullName}
                    </Link>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[lead.leadStatus]}`}
                    >
                      {getStatusLabel(lead.leadStatus, locale)}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {[lead.company, lead.email].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>

              {canManage ? (
                <button
                  type="button"
                  disabled={unlinkingId === lead.id}
                  onClick={() => handleUnlink(lead)}
                  className="no-print inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <UnlinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {unlinkingId === lead.id
                      ? tr("Unlinking…", "Đang hủy…")
                      : tr("Unlink", "Hủy liên kết")}
                  </span>
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <LinkPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title={tr("Link lead", "Liên kết khách hàng tiềm năng")}
        description={tr(
          `Choose a lead to link to this ${entityLabel}.`,
          `Chọn một khách hàng tiềm năng để liên kết với ${entityLabel} này.`,
        )}
        options={options}
        linkedIds={new Set(leads.map((lead) => lead.id))}
        loading={optionsLoading}
        error={optionsError}
        onLink={handleLink}
      />
    </section>
  );
}
