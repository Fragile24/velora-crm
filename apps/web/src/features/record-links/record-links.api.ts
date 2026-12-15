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

export function listCampaignLinkOptions(
  tenantSlug: string,
  signal?: AbortSignal,
  locale: LocaleCode = "en",
): Promise<RecordLinkOption[]> {
  return apiFetch<{
    items: {
      id: string;
      name: string;
      type: CampaignType;
      status: CampaignStatus;
    }[];
  }>("/api/campaigns?page=1&pageSize=100&sortBy=name&sortOrder=asc", {
    tenantSlug,
    signal,
  }).then((response) =>
    response.items.map((campaign) => ({
      id: campaign.id,
      label: campaign.name,
      description: `${getCampaignTypeLabel(campaign.type, locale)} · ${getCampaignStatusLabel(campaign.status, locale)}`,
    })),
  );
}

export function listDealLinkOptions(
  tenantSlug: string,
  signal?: AbortSignal,
  locale: LocaleCode = "en",
): Promise<RecordLinkOption[]> {
  return apiFetch<{
    items: {
      id: string;
      title: string;
      stage: DealStage;
      accountName: string | null;
    }[];
  }>("/api/deals?page=1&pageSize=100&sortBy=createdAt&sortOrder=desc", {
    tenantSlug,
    signal,
  }).then((response) =>
    response.items.map((deal) => ({
      id: deal.id,
      label: deal.title,
      description: [getStageLabel(deal.stage, locale), deal.accountName]
        .filter(Boolean)
        .join(" · "),
    })),
  );
}

export function listLeadLinkOptions(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<RecordLinkOption[]> {
  return apiFetch<{
    items: {
      id: string;
      fullName: string;
      company: string;
      email: string | null;
    }[];
  }>("/api/leads?page=1&pageSize=100&sortBy=createdAt&sortOrder=desc", {
    tenantSlug,
    signal,
  }).then((response) =>
    response.items.map((lead) => ({
      id: lead.id,
      label: lead.fullName,
      description: [lead.company, lead.email].filter(Boolean).join(" · "),
    })),
  );
}
