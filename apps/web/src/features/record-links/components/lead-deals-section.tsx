"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { BriefcaseBusinessIcon, PlusIcon, UnlinkIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CRM_FORM_SECTION_CLASS } from "@/components/crm/form-styles";
import {
  formatDealDate,
  formatDealValue,
  getStageLabel,
  STAGE_BADGE_CLASSES,
} from "@/features/deals/deals.constants";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  linkLeadDeal,
  listDealLinkOptions,
  listLeadDeals,
  unlinkLeadDeal,
} from "../record-links.api";
import type { LinkedDeal, RecordLinkOption } from "../record-links.types";
import { LinkPickerDialog } from "./link-picker-dialog";

export function LeadDealsSection({ leadId }: { leadId: string }) {
  const { tenantSlug, can } = useTenant();
  const { tr, locale } = useI18n();
  const canRead = can("deals:read");
  const canManage = can("leads:update");

  const [deals, setDeals] = useState<LinkedDeal[]>([]);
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

    listLeadDeals(leadId, tenantSlug, controller.signal)
      .then((data) => {
        if (!active) return;
        setDeals(data);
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
      setOptions(await listDealLinkOptions(tenantSlug, undefined, locale));
    } catch (err) {
      setOptionsError(
        err instanceof Error
          ? err.message
          : tr("Failed to load deals", "Không thể tải danh sách cơ hội"),
      );
    } finally {
      setOptionsLoading(false);
    }
  };

  const handleLink = async (dealId: string) => {
    await linkLeadDeal(leadId, dealId, tenantSlug);
    toast.success(tr("Deal linked", "Đã liên kết cơ hội"));
    setRefreshTick((tick) => tick + 1);
  };

  const handleUnlink = async (deal: LinkedDeal) => {
    setUnlinkingId(deal.id);
    try {
      await unlinkLeadDeal(leadId, deal.id, tenantSlug);
      setDeals((current) => current.filter((item) => item.id !== deal.id));
      toast.success(tr("Deal unlinked", "Đã hủy liên kết cơ hội"));
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to unlink deal", "Không thể hủy liên kết cơ hội"),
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
            <BriefcaseBusinessIcon
              className="h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <span>{tr("Deals", "Cơ hội")}</span>
            {deals.length > 0 ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {deals.length}
              </span>
            ) : null}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {tr("Deals connected to this lead.", "Các cơ hội gắn với khách hàng tiềm năng này.")}
          </p>
        </div>

        {canManage ? (
          <Button
            onClick={openPicker}
            className="no-print inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            <span>{tr("Link deal", "Liên kết cơ hội")}</span>
          </Button>
        ) : null}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">
          {tr("Loading deals…", "Đang tải cơ hội…")}
        </p>
      ) : error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-red-600">
            {error === "__load_error__"
              ? tr(
                  "Failed to load linked deals",
                  "Không thể tải các cơ hội đã liên kết",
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
      ) : deals.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-sm text-slate-500">
          {tr("No deals linked yet.", "Chưa có cơ hội nào được liên kết.")}
        </p>
      ) : (
        <ul className="space-y-2">
          {deals.map((deal) => (
            <li
              key={deal.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
            >
              <div className="min-w-0">
                <Link
                  href={`/deals/${deal.id}`}
                  className="font-medium text-blue-700 hover:underline"
                >
                  {deal.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-full border px-2 py-0.5 font-medium ${STAGE_BADGE_CLASSES[deal.stage]}`}
                  >
                    {getStageLabel(deal.stage, locale)}
                  </span>
                  <span className="font-medium text-slate-700">
                    {formatDealValue(deal.value, deal.currency)}
                  </span>
                  {deal.expectedCloseAt ? (
                    <span className="text-slate-500">
                      {tr("Closes", "Chốt")}{" "}
                      {formatDealDate(deal.expectedCloseAt, locale)}
                    </span>
                  ) : null}
                  {deal.accountName ? (
                    <span className="text-slate-500">{deal.accountName}</span>
                  ) : null}
                  {deal.contactName ? (
                    <span className="text-slate-500">{deal.contactName}</span>
                  ) : null}
                </div>
              </div>

              {canManage ? (
                <button
                  type="button"
                  disabled={unlinkingId === deal.id}
                  onClick={() => handleUnlink(deal)}
                  className="no-print inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <UnlinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {unlinkingId === deal.id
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
        title={tr("Link deal", "Liên kết cơ hội")}
        description={tr(
          "Choose a deal to link to this lead.",
          "Chọn một cơ hội để liên kết với khách hàng tiềm năng này.",
        )}
        options={options}
        linkedIds={new Set(deals.map((deal) => deal.id))}
        loading={optionsLoading}
        error={optionsError}
        onLink={handleLink}
      />
    </section>
  );
}
