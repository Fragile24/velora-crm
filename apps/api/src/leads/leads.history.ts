import { avatarLabel, enumLabel } from '../history/history.constants.js';
import type { HistoryField } from '../history/history.types.js';

export interface LeadHistoryRecord {
  ownerId: string | null;
  owner: { name: string } | null;
  firstName: string | null;
  lastName: string;
  company: string;
  avatarUrl: string | null;
  title: string | null;
  email: string | null;
  secondaryEmail: string | null;
  phone: string | null;
  mobile: string | null;
  fax: string | null;
  website: string | null;
  leadSource: string | null;
  leadStatus: string;
  industry: string | null;
  noOfEmployees: number | null;
  annualRevenue: unknown;
  rating: string | null;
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

export const LEAD_HISTORY_FIELDS: readonly HistoryField<LeadHistoryRecord>[] =
  [
    {
      key: 'ownerId',
      label: 'Lead owner',
      get: (lead) => lead.owner?.name ?? null,
      compare: (lead) => lead.ownerId ?? null,
    },
    { key: 'firstName', label: 'First name', get: (lead) => lead.firstName },
    { key: 'lastName', label: 'Last name', get: (lead) => lead.lastName },
    { key: 'company', label: 'Company', get: (lead) => lead.company },
    { key: 'title', label: 'Title', get: (lead) => lead.title },
    { key: 'email', label: 'Email', get: (lead) => lead.email },
    {
      key: 'secondaryEmail',
      label: 'Secondary email',
      get: (lead) => lead.secondaryEmail,
    },
    { key: 'phone', label: 'Phone', get: (lead) => lead.phone },
    { key: 'mobile', label: 'Mobile', get: (lead) => lead.mobile },
    { key: 'fax', label: 'Fax', get: (lead) => lead.fax },
    { key: 'website', label: 'Website', get: (lead) => lead.website },
    {
      key: 'leadSource',
      label: 'Lead source',
      get: (lead) => enumLabel(lead.leadSource),
    },
    {
      key: 'leadStatus',
      label: 'Lead status',
      get: (lead) => enumLabel(lead.leadStatus),
    },
    { key: 'industry', label: 'Industry', get: (lead) => lead.industry },
    {
      key: 'noOfEmployees',
      label: 'Employees',
      get: (lead) => lead.noOfEmployees,
    },
    {
      key: 'annualRevenue',
      label: 'Annual revenue',
      get: (lead) => lead.annualRevenue,
    },
    {
      key: 'rating',
      label: 'Rating',
      get: (lead) => enumLabel(lead.rating),
    },
    {
      key: 'emailOptOut',
      label: 'Email opt out',
      get: (lead) => lead.emailOptOut,
    },
    { key: 'skypeId', label: 'Skype ID', get: (lead) => lead.skypeId },
    { key: 'twitter', label: 'Twitter', get: (lead) => lead.twitter },
    { key: 'country', label: 'Country', get: (lead) => lead.country },
    { key: 'building', label: 'Building', get: (lead) => lead.building },
    { key: 'street', label: 'Street', get: (lead) => lead.street },
    { key: 'city', label: 'City', get: (lead) => lead.city },
    { key: 'state', label: 'State', get: (lead) => lead.state },
    { key: 'zipCode', label: 'ZIP code', get: (lead) => lead.zipCode },
    {
      key: 'coordinates',
      label: 'Coordinates',
      get: (lead) => lead.coordinates,
    },
    {
      key: 'description',
      label: 'Description',
      get: (lead) => lead.description,
    },
    {
      key: 'avatarUrl',
      label: 'Avatar',
      get: (lead) => avatarLabel(lead.avatarUrl),
      compare: (lead) => lead.avatarUrl,
    },
  ];
