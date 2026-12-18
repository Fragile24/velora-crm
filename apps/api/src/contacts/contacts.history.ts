import { avatarLabel, enumLabel } from '../history/history.constants.js';
import type { HistoryField } from '../history/history.types.js';

export interface ContactHistoryRecord {
  ownerId: string | null;
  accountId: string | null;
  owner: { name: string } | null;
  account: { name: string } | null;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  email: string;
  secondaryEmail: string | null;
  phone: string | null;
  mobile: string | null;
  fax: string | null;
  website: string | null;
  title: string | null;
  department: string | null;
  status: string;
  emailOptOut: boolean;
  skypeId: string | null;
  twitter: string | null;
  country: string | null;
  building: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  coordinates: string | null;
  description: string | null;
}

export const CONTACT_HISTORY_FIELDS: readonly HistoryField<ContactHistoryRecord>[] =
  [
    {
      key: 'ownerId',
      label: 'Contact owner',
      get: (contact) => contact.owner?.name ?? null,
      compare: (contact) => contact.ownerId ?? null,
    },
    {
      key: 'accountId',
      label: 'Account',
      get: (contact) => contact.account?.name ?? null,
      compare: (contact) => contact.accountId ?? null,
    },
    {
      key: 'firstName',
      label: 'First name',
      get: (contact) => contact.firstName,
    },
    {
      key: 'lastName',
      label: 'Last name',
      get: (contact) => contact.lastName,
    },
    { key: 'title', label: 'Title', get: (contact) => contact.title },
    {
      key: 'department',
      label: 'Department',
      get: (contact) => contact.department,
    },
    { key: 'email', label: 'Email', get: (contact) => contact.email },
    {
      key: 'secondaryEmail',
      label: 'Secondary email',
      get: (contact) => contact.secondaryEmail,
    },
    { key: 'phone', label: 'Phone', get: (contact) => contact.phone },
    { key: 'mobile', label: 'Mobile', get: (contact) => contact.mobile },
    { key: 'fax', label: 'Fax', get: (contact) => contact.fax },
    { key: 'website', label: 'Website', get: (contact) => contact.website },
    {
      key: 'status',
      label: 'Contact status',
      get: (contact) => enumLabel(contact.status),
    },
    {
      key: 'emailOptOut',
      label: 'Email opt out',
      get: (contact) => contact.emailOptOut,
    },
    { key: 'skypeId', label: 'Skype ID', get: (contact) => contact.skypeId },
    { key: 'twitter', label: 'Twitter', get: (contact) => contact.twitter },
    {
      key: 'country',
      label: 'Country',
      get: (contact) => contact.country,
    },
    {
      key: 'building',
      label: 'Building',
      get: (contact) => contact.building,
    },
    { key: 'street', label: 'Street', get: (contact) => contact.street },
    { key: 'city', label: 'City', get: (contact) => contact.city },
    { key: 'state', label: 'State', get: (contact) => contact.state },
    {
      key: 'zipCode',
      label: 'ZIP code',
      get: (contact) => contact.zipCode,
    },
    {
      key: 'coordinates',
      label: 'Coordinates',
      get: (contact) => contact.coordinates,
    },
    {
      key: 'description',
      label: 'Description',
      get: (contact) => contact.description,
    },
    {
      key: 'avatarUrl',
      label: 'Avatar',
      get: (contact) => avatarLabel(contact.avatarUrl),
      compare: (contact) => contact.avatarUrl,
    },
  ];
