import { enumLabel, fullName } from '../history/history.constants.js';
import type { HistoryField } from '../history/history.types.js';

export interface ActivityHistoryRecord {
  ownerId: string | null;
  accountId: string | null;
  contactId: string | null;
  dealId: string | null;
  owner: { name: string } | null;
  account: { name: string } | null;
  contact: { firstName: string; lastName: string } | null;
  deal: { title: string } | null;
  subject: string;
  body: string | null;
  priority: string;
  status: string;
  location: string | null;
  dueAt: Date | null;
  startAt: Date | null;
  endAt: Date | null;
  durationMinutes: number | null;
  callDirection: string | null;
  callResult: string | null;
  completedAt: Date | null;
}

export const ACTIVITY_HISTORY_FIELDS: readonly HistoryField<ActivityHistoryRecord>[] =
  [
    {
      key: 'ownerId',
      label: 'Assigned to',
      get: (activity) => activity.owner?.name ?? null,
      compare: (activity) => activity.ownerId ?? null,
    },
    {
      key: 'accountId',
      label: 'Account',
      get: (activity) => activity.account?.name ?? null,
      compare: (activity) => activity.accountId ?? null,
    },
    {
      key: 'contactId',
      label: 'Contact',
      get: (activity) =>
        activity.contact
          ? fullName(activity.contact.firstName, activity.contact.lastName)
          : null,
      compare: (activity) => activity.contactId ?? null,
    },
    {
      key: 'dealId',
      label: 'Deal',
      get: (activity) => activity.deal?.title ?? null,
      compare: (activity) => activity.dealId ?? null,
    },
    {
      key: 'subject',
      label: 'Subject',
      get: (activity) => activity.subject,
    },
    { key: 'body', label: 'Description', get: (activity) => activity.body },
    {
      key: 'priority',
      label: 'Priority',
      get: (activity) => enumLabel(activity.priority),
    },
    {
      key: 'status',
      label: 'Status',
      get: (activity) => enumLabel(activity.status),
    },
    {
      key: 'location',
      label: 'Location',
      get: (activity) => activity.location,
    },
    {
      key: 'dueAt',
      label: 'Due date',
      kind: 'datetime',
      get: (activity) => activity.dueAt,
    },
    {
      key: 'startAt',
      label: 'Start',
      kind: 'datetime',
      get: (activity) => activity.startAt,
    },
    {
      key: 'endAt',
      label: 'End',
      kind: 'datetime',
      get: (activity) => activity.endAt,
    },
    {
      key: 'durationMinutes',
      label: 'Duration',
      get: (activity) =>
        activity.durationMinutes === null
          ? null
          : `${activity.durationMinutes} minutes`,
    },
    {
      key: 'callDirection',
      label: 'Call direction',
      get: (activity) => enumLabel(activity.callDirection),
    },
    {
      key: 'callResult',
      label: 'Call result',
      get: (activity) => activity.callResult,
    },
    {
      key: 'completedAt',
      label: 'Completed at',
      kind: 'datetime',
      get: (activity) => activity.completedAt,
    },
  ];
