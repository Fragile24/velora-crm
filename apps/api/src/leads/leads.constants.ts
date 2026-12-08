import {
  LeadRating,
  LeadSource,
  LeadStatus,
} from '../generated/prisma/client.js';

export const LEAD_SOURCES = Object.values(LeadSource);
export const LEAD_STATUSES = Object.values(LeadStatus);
export const LEAD_RATINGS = Object.values(LeadRating);

export const LEAD_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'lastName',
  'firstName',
  'company',
  'email',
  'phone',
  'leadSource',
  'leadStatus',
  'rating',
  'industry',
  'annualRevenue',
  'noOfEmployees',
  'city',
  'country',
] as const;

export type LeadSortField = (typeof LEAD_SORT_FIELDS)[number];

export const LEAD_MASS_UPDATABLE_FIELDS = [
  'leadStatus',
  'leadSource',
  'rating',
  'industry',
  'ownerId',
  'emailOptOut',
  'country',
  'city',
  'state',
] as const;

export type LeadMassUpdatableField =
  (typeof LEAD_MASS_UPDATABLE_FIELDS)[number];

export const LEAD_EXPORT_COLUMN_KEYS = [
  'id',
  'ownerName',
  'firstName',
  'lastName',
  'company',
  'title',
  'email',
  'secondaryEmail',
  'phone',
  'mobile',
  'fax',
  'website',
  'leadSource',
  'leadStatus',
  'industry',
  'noOfEmployees',
  'annualRevenue',
  'rating',
  'emailOptOut',
  'skypeId',
  'twitter',
  'country',
  'building',
  'street',
  'city',
  'state',
  'zipCode',
  'coordinates',
  'description',
  'createdAt',
  'updatedAt',
] as const;

export type LeadExportColumnKey = (typeof LEAD_EXPORT_COLUMN_KEYS)[number];
