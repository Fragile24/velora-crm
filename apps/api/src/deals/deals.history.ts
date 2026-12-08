import { enumLabel, fullName } from '../history/history.constants.js';
import type { HistoryField } from '../history/history.types.js';

export interface DealHistoryRecord {
  owner: { name: string } | null;
  account: { name: string } | null;
  contact: {
    firstName: string;
    lastName: string;
  } | null;
  title: string;
  valueCents: number;
  currency: string;
  stage: string;
  expectedCloseAt: Date | null;
  description: string | null;
}

function formatDealValue(deal: DealHistoryRecord): string {
  return `${deal.currency} ${(deal.valueCents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const DEAL_HISTORY_FIELDS: readonly HistoryField<DealHistoryRecord>[] =
  [
    {
      key: 'ownerId',
      label: 'Deal owner',
      get: (deal) => deal.owner?.name ?? null,
    },
    {
      key: 'accountId',
      label: 'Account',
      get: (deal) => deal.account?.name ?? null,
    },
    {
      key: 'contactId',
      label: 'Contact',
      get: (deal) =>
        deal.contact
          ? fullName(deal.contact.firstName, deal.contact.lastName)
          : null,
    },
    { key: 'title', label: 'Deal title', get: (deal) => deal.title },
    {
      key: 'valueCents',
      label: 'Deal value',
      get: (deal) => formatDealValue(deal),
    },
    { key: 'currency', label: 'Currency', get: (deal) => deal.currency },
    {
      key: 'stage',
      label: 'Stage',
      get: (deal) => enumLabel(deal.stage),
    },
    {
      key: 'expectedCloseAt',
      label: 'Expected close',
      kind: 'date',
      get: (deal) => deal.expectedCloseAt,
    },
    {
      key: 'description',
      label: 'Description',
      get: (deal) => deal.description,
    },
  ];
