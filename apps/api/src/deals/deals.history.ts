import { storedToMajor } from '../common/money.js';
import { enumLabel, fullName } from '../history/history.constants.js';
import type { HistoryField } from '../history/history.types.js';

export interface DealHistoryRecord {
  ownerId: string | null;
  accountId: string | null;
  contactId: string | null;
  owner: { name: string } | null;
  account: { name: string } | null;
  contact: {
    firstName: string;
    lastName: string;
  } | null;
  title: string;
  valueCents: number | bigint;
  currency: string;
  stage: string;
  expectedCloseAt: Date | null;
  description: string | null;
}

function formatDealValue(deal: DealHistoryRecord): string {
  const digits = deal.currency === 'VND' || deal.currency === 'JPY' ? 0 : 2;
  return `${deal.currency} ${storedToMajor(deal.valueCents, deal.currency).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export const DEAL_HISTORY_FIELDS: readonly HistoryField<DealHistoryRecord>[] =
  [
    {
      key: 'ownerId',
      label: 'Deal owner',
      get: (deal) => deal.owner?.name ?? null,
      compare: (deal) => deal.ownerId ?? null,
    },
    {
      key: 'accountId',
      label: 'Account',
      get: (deal) => deal.account?.name ?? null,
      compare: (deal) => deal.accountId ?? null,
    },
    {
      key: 'contactId',
      label: 'Contact',
      get: (deal) =>
        deal.contact
          ? fullName(deal.contact.firstName, deal.contact.lastName)
          : null,
      compare: (deal) => deal.contactId ?? null,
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
