import { avatarLabel, enumLabel } from '../history/history.constants.js';
import type { HistoryField } from '../history/history.types.js';

export interface AccountHistoryRecord {
  ownerId: string | null;
  owner: { name: string } | null;
  name: string;
  avatarUrl: string | null;
  domain: string | null;
  type: string;
  industry: string | null;
  email: string | null;
  phone: string | null;
  fax: string | null;
  website: string | null;
  noOfEmployees: number | null;
  annualRevenue: unknown;
  country: string | null;
  building: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  coordinates: string | null;
  description: string | null;
}

export const ACCOUNT_HISTORY_FIELDS: readonly HistoryField<AccountHistoryRecord>[] =
  [
    {
      key: 'ownerId',
      label: 'Account owner',
      get: (account) => account.owner?.name ?? null,
      compare: (account) => account.ownerId ?? null,
    },
    { key: 'name', label: 'Account name', get: (account) => account.name },
    { key: 'domain', label: 'Domain', get: (account) => account.domain },
    {
      key: 'type',
      label: 'Type',
      get: (account) => enumLabel(account.type),
    },
    {
      key: 'industry',
      label: 'Industry',
      get: (account) => account.industry,
    },
    { key: 'email', label: 'Email', get: (account) => account.email },
    { key: 'phone', label: 'Phone', get: (account) => account.phone },
    { key: 'fax', label: 'Fax', get: (account) => account.fax },
    { key: 'website', label: 'Website', get: (account) => account.website },
    {
      key: 'noOfEmployees',
      label: 'Employees',
      get: (account) => account.noOfEmployees,
    },
    {
      key: 'annualRevenue',
      label: 'Annual revenue',
      get: (account) => account.annualRevenue,
    },
    { key: 'country', label: 'Country', get: (account) => account.country },
    { key: 'building', label: 'Building', get: (account) => account.building },
    { key: 'street', label: 'Street', get: (account) => account.street },
    { key: 'city', label: 'City', get: (account) => account.city },
    { key: 'state', label: 'State', get: (account) => account.state },
    { key: 'zipCode', label: 'ZIP code', get: (account) => account.zipCode },
    {
      key: 'coordinates',
      label: 'Coordinates',
      get: (account) => account.coordinates,
    },
    {
      key: 'description',
      label: 'Description',
      get: (account) => account.description,
    },
    {
      key: 'avatarUrl',
      label: 'Avatar',
      get: (account) => avatarLabel(account.avatarUrl),
      compare: (account) => account.avatarUrl,
    },
  ];
