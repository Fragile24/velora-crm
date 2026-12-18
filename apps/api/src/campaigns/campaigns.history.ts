import { enumLabel } from '../history/history.constants.js';
import type { HistoryField } from '../history/history.types.js';

export interface CampaignHistoryRecord {
  ownerId: string | null;
  owner: { name: string } | null;
  name: string;
  type: string;
  status: string;
  startDate: Date | null;
  endDate: Date | null;
  budget: unknown;
  expectedRevenue: unknown;
  description: string | null;
}

export const CAMPAIGN_HISTORY_FIELDS: readonly HistoryField<CampaignHistoryRecord>[] =
  [
    {
      key: 'ownerId',
      label: 'Campaign owner',
      get: (campaign) => campaign.owner?.name ?? null,
      compare: (campaign) => campaign.ownerId ?? null,
    },
    {
      key: 'name',
      label: 'Campaign name',
      get: (campaign) => campaign.name,
    },
    {
      key: 'type',
      label: 'Type',
      get: (campaign) => enumLabel(campaign.type),
    },
    {
      key: 'status',
      label: 'Status',
      get: (campaign) => enumLabel(campaign.status),
    },
    {
      key: 'startDate',
      label: 'Start date',
      kind: 'date',
      get: (campaign) => campaign.startDate,
    },
    {
      key: 'endDate',
      label: 'End date',
      kind: 'date',
      get: (campaign) => campaign.endDate,
    },
    { key: 'budget', label: 'Budget', get: (campaign) => campaign.budget },
    {
      key: 'expectedRevenue',
      label: 'Expected revenue',
      get: (campaign) => campaign.expectedRevenue,
    },
    {
      key: 'description',
      label: 'Description',
      get: (campaign) => campaign.description,
    },
  ];
