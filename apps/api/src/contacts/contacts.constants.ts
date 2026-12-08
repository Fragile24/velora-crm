import { ContactStatus } from '../generated/prisma/client.js';

export const CONTACT_STATUSES = Object.values(ContactStatus);

export const CONTACT_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'firstName',
  'lastName',
  'email',
  'phone',
  'title',
  'department',
  'status',
  'city',
  'country',
] as const;

export type ContactSortField = (typeof CONTACT_SORT_FIELDS)[number];

export const CONTACT_MASS_UPDATABLE_FIELDS = [
  'status',
  'ownerId',
  'emailOptOut',
  'department',
  'country',
  'city',
  'state',
] as const;

export type ContactMassUpdatableField =
  (typeof CONTACT_MASS_UPDATABLE_FIELDS)[number];

export const CONTACT_EXPORT_COLUMN_KEYS = [
  'id',
  'ownerName',
  'firstName',
  'lastName',
  'accountName',
  'title',
  'department',
  'email',
  'secondaryEmail',
  'phone',
  'mobile',
  'fax',
  'website',
  'status',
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

export type ContactExportColumnKey =
  (typeof CONTACT_EXPORT_COLUMN_KEYS)[number];
