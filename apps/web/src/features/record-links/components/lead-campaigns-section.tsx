"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { MegaphoneIcon, PlusIcon, UnlinkIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CRM_FORM_SECTION_CLASS } from "@/components/crm/form-styles";
import {
  getCampaignStatusLabel,
  getCampaignTypeLabel,
  STATUS_BADGE_CLASSES,
  TYPE_BADGE_CLASSES,
} from "@/features/campaigns/campaigns.constants";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  linkLeadCampaign,
  listCampaignLinkOptions,
  listLeadCampaigns,
  unlinkLeadCampaign,
} from "../record-links.api";
import type {
  LinkedCampaign,
  RecordLinkOption,
} from "../record-links.types";
import { LinkPickerDialog } from "./link-picker-dialog";

function formatDate(value: string | null, locale: string): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString(locale === "vi" ? "vi-VN" : "en-US");
}

export function LeadCampaignsSection({ leadId }: { leadId: string }) {
  const { tenantSlug, can, hasFeature } = useTenant();
  const { tr, locale } = useI18n();
  const campaignsEnabled = hasFeature("campaigns");
  const canRead = can("campaigns:read") && campaignsEnabled;
  const canManage = can("leads:update") && campaignsEnabled;

  const [campaigns, setCampaigns] = useState<LinkedCampaign[]>([]);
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

    listLeadCampaigns(leadId, tenantSlug, controller.signal)
      .then((data) => {
        if (!active) return;
        setCampaigns(data);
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
  }, [canRead, leadId, refreshTick, tenantSlug]);

  const openPicker = async () => {
    setPickerOpen(true);
    setOptionsLoading(true);
    setOptionsError(null);
    try {
      setOptions(await listCampaignLinkOptions(tenantSlug, undefined, locale));
    } catch (err) {
      setOptionsError(
        err instanceof Error
          ? err.message
          : tr("Failed to load campaigns", "Không thể tải danh sách chiến dịch"),
      );
    } finally {
      setOptionsLoading(false);
    }
  };

  const handleLink = async (campaignId: string) => {
    await linkLeadCampaign(leadId, campaignId, tenantSlug);
    toast.success(tr("Campaign linked", "Đã liên kết chiến dịch"));
    setRefreshTick((tick) => tick + 1);
  };

  const handleUnlink = async (campaign: LinkedCampaign) => {
    setUnlinkingId(campaign.id);
    try {
      await unlinkLeadCampaign(leadId, campaign.id, tenantSlug);
      setCampaigns((current) =>
        current.filter((item) => item.id !== campaign.id),
      );
      toast.success(tr("Campaign unlinked", "Đã hủy liên kết chiến dịch"));
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to unlink campaign", "Không thể hủy liên kết chiến dịch"),
      );
    } finally {
      setUnlinkingId(null);
    }
  };

  if (!canRead) {
    return null;
  }

  return (
    <section className={CRM_FORM_SECTION_CLASS}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900">
            <MegaphoneIcon
              className="h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <span>{tr("Campaigns", "Chiến dịch")}</span>
            {campaigns.length > 0 ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {campaigns.length}
              </span>
            ) : null}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {tr("Campaigns this lead is part of.", "Các chiến dịch có khách hàng tiềm năng này.")}
          </p>
        </div>

        {canManage ? (
          <Button
            onClick={openPicker}
            className="no-print inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            <span>{tr("Link campaign", "Liên kết chiến dịch")}</span>
          </Button>
        ) : null}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">
          {tr("Loading campaigns…", "Đang tải chiến dịch…")}
        </p>
      ) : error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-red-600">
            {error === "__load_error__"
              ? tr(
                  "Failed to load linked campaigns",
                  "Không thể tải các chiến dịch đã liên kết",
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
      ) : campaigns.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-sm text-slate-500">
          {tr("No campaigns linked yet.", "Chưa có chiến dịch nào được liên kết.")}
        </p>
      ) : (
        <ul className="space-y-2">
          {campaigns.map((campaign) => {
            const start = formatDate(campaign.startDate, locale);
            const end = formatDate(campaign.endDate, locale);
            return (
              <li
                key={campaign.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
              >
                <div className="min-w-0">
                  <Link
                    href={`/campaigns/${campaign.id}`}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    {campaign.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full border px-2 py-0.5 font-medium ${TYPE_BADGE_CLASSES[campaign.type]}`}
                    >
                      {getCampaignTypeLabel(campaign.type, locale)}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-medium ${STATUS_BADGE_CLASSES[campaign.status]}`}
                    >
                      {getCampaignStatusLabel(campaign.status, locale)}
                    </span>
                    {start || end ? (
                      <span className="text-slate-500">
                        {[start, end].filter(Boolean).join(" → ")}
                      </span>
                    ) : null}
                    {campaign.ownerName ? (
                      <span className="text-slate-500">
                        {campaign.ownerName}
                      </span>
                    ) : null}
                  </div>
                </div>

                {canManage ? (
                  <button
                    type="button"
                    disabled={unlinkingId === campaign.id}
                    onClick={() => handleUnlink(campaign)}
                    className="no-print inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <UnlinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {unlinkingId === campaign.id
                        ? tr("Unlinking…", "Đang hủy…")
                        : tr("Unlink", "Hủy liên kết")}
                    </span>
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <LinkPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title={tr("Link campaign", "Liên kết chiến dịch")}
        description={tr(
          "Choose a campaign to link to this lead.",
          "Chọn một chiến dịch để liên kết với khách hàng tiềm năng này.",
        )}
        options={options}
        linkedIds={new Set(campaigns.map((campaign) => campaign.id))}
        loading={optionsLoading}
        error={optionsError}
        onLink={handleLink}
      />
    </section>
  );
}
