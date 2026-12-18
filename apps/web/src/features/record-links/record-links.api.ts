import {
  getCampaignStatusLabel,
  getCampaignTypeLabel,
} from "@/features/campaigns/campaigns.constants";
import type {
  CampaignStatus,
  CampaignType,
} from "@/features/campaigns/campaigns.types";
import { getStageLabel } from "@/features/deals/deals.constants";
import type { DealStage } from "@/features/deals/deals.types";
import { apiFetch } from "@/lib/api-client";
import type { LocaleCode } from "@/lib/i18n/locales";
import type {
  LinkedCampaign,
  LinkedDeal,
  LinkedLead,
  RecordLinkOption,
} from "./record-links.types";

export function listLeadCampaigns(
  leadId: string,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<LinkedCampaign[]> {
  return apiFetch<LinkedCampaign[]>(`/api/leads/${leadId}/campaigns`, {
    tenantSlug,
    signal,
  });
}

export function listLeadDeals(
  leadId: string,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<LinkedDeal[]> {
  return apiFetch<LinkedDeal[]>(`/api/leads/${leadId}/deals`, {
    tenantSlug,
    signal,
  });
}

export function listCampaignLeads(
  campaignId: string,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<LinkedLead[]> {
  return apiFetch<LinkedLead[]>(`/api/campaigns/${campaignId}/leads`, {
    tenantSlug,
    signal,
  });
}

export function listDealLeads(
  dealId: string,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<LinkedLead[]> {
  return apiFetch<LinkedLead[]>(`/api/deals/${dealId}/leads`, {
    tenantSlug,
    signal,
  });
}

export function linkLeadCampaign(
  leadId: string,
  campaignId: string,
  tenantSlug: string,
): Promise<{ linked: boolean }> {
  return apiFetch<{ linked: boolean }>(`/api/leads/${leadId}/campaigns`, {
    method: "POST",
    tenantSlug,
    body: { campaignId },
  });
}

export function unlinkLeadCampaign(
  leadId: string,
  campaignId: string,
  tenantSlug: string,
): Promise<{ unlinked: boolean }> {
  return apiFetch<{ unlinked: boolean }>(
    `/api/leads/${leadId}/campaigns/${campaignId}`,
    { method: "DELETE", tenantSlug },
  );
}

export function linkLeadDeal(
  leadId: string,
  dealId: string,
  tenantSlug: string,
): Promise<{ linked: boolean }> {
  return apiFetch<{ linked: boolean }>(`/api/leads/${leadId}/deals`, {
    method: "POST",
    tenantSlug,
    body: { dealId },
  });
}

export function unlinkLeadDeal(
  leadId: string,
  dealId: string,
  tenantSlug: string,
): Promise<{ unlinked: boolean }> {
  return apiFetch<{ unlinked: boolean }>(
    `/api/leads/${leadId}/deals/${dealId}`,
    { method: "DELETE", tenantSlug },
  );
}

export function linkLeadToCampaign(
  campaignId: string,
  leadId: string,
  tenantSlug: string,
): Promise<{ linked: boolean }> {
  return apiFetch<{ linked: boolean }>(`/api/campaigns/${campaignId}/leads`, {
    method: "POST",
    tenantSlug,
    body: { leadId },
  });
}

export function unlinkLeadFromCampaign(
  campaignId: string,
  leadId: string,
  tenantSlug: string,
): Promise<{ unlinked: boolean }> {
  return apiFetch<{ unlinked: boolean }>(
    `/api/campaigns/${campaignId}/leads/${leadId}`,
    { method: "DELETE", tenantSlug },
  );
}

export function linkLeadToDeal(
  dealId: string,
  leadId: string,
  tenantSlug: string,
): Promise<{ linked: boolean }> {
  return apiFetch<{ linked: boolean }>(`/api/deals/${dealId}/leads`, {
    method: "POST",
    tenantSlug,
    body: { leadId },
  });
}

export function unlinkLeadFromDeal(
  dealId: string,
  leadId: string,
  tenantSlug: string,
): Promise<{ unlinked: boolean }> {
  return apiFetch<{ unlinked: boolean }>(`/api/deals/${dealId}/leads/${leadId}`, {
    method: "DELETE",
    tenantSlug,
  });
}

async function fetchAllPages<T>(
  resource: string,
  sortBy: string,
  sortOrder: "asc" | "desc",
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  while (page <= 100) {
    const response = await apiFetch<{
      items: T[];
      meta?: { pageCount?: number; total?: number };
    }>(
      `/api/${resource}?page=${page}&pageSize=100&sortBy=${sortBy}&sortOrder=${sortOrder}`,
      { tenantSlug, signal },
    );
    items.push(...response.items);
    const pageCount = Math.max(1, response.meta?.pageCount ?? 1);
    if (page >= pageCount || response.items.length === 0) break;
    page += 1;
  }
  return items;
}

export function listCampaignLinkOptions(
  tenantSlug: string,
  signal?: AbortSignal,
  locale: LocaleCode = "en",
): Promise<RecordLinkOption[]> {
  return fetchAllPages<{
    id: string;
    name: string;
    type: CampaignType;
    status: CampaignStatus;
  }>("campaigns", "name", "asc", tenantSlug, signal).then((items) =>
    items.map((campaign) => ({
      id: campaign.id,
      label: campaign.name,
      description: `${getCampaignTypeLabel(campaign.type, locale)} ? ${getCampaignStatusLabel(campaign.status, locale)}`,
    })),
  );
}

export function listDealLinkOptions(
  tenantSlug: string,
  signal?: AbortSignal,
  locale: LocaleCode = "en",
): Promise<RecordLinkOption[]> {
  return fetchAllPages<{
    id: string;
    title: string;
    stage: DealStage;
    accountName: string | null;
  }>("deals", "createdAt", "desc", tenantSlug, signal).then((items) =>
    items.map((deal) => ({
      id: deal.id,
      label: deal.title,
      description: [getStageLabel(deal.stage, locale), deal.accountName]
        .filter(Boolean)
        .join(" ? "),
    })),
  );
}

export function listLeadLinkOptions(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<RecordLinkOption[]> {
  return fetchAllPages<{
    id: string;
    fullName: string;
    company: string;
    email: string | null;
  }>("leads", "createdAt", "desc", tenantSlug, signal).then((items) =>
    items.map((lead) => ({
      id: lead.id,
      label: lead.fullName,
      description: [lead.company, lead.email].filter(Boolean).join(" ? "),
    })),
  );
}
