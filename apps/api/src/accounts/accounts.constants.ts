import { AccountType } from '../generated/prisma/client.js';

export const ACCOUNT_TYPES = Object.values(AccountType);

export const ACCOUNT_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'name',
  'domain',
  'type',
  'industry',
  'noOfEmployees',
  'annualRevenue',
  'city',
  'country',
] as const;

export type AccountSortField = (typeof ACCOUNT_SORT_FIELDS)[number];

export const ACCOUNT_MASS_UPDATABLE_FIELDS = [
  'type',
  'ownerId',
  'industry',
  'country',
  'city',
  'state',
] as const;

export type AccountMassUpdatableField =
  (typeof ACCOUNT_MASS_UPDATABLE_FIELDS)[number];

export const ACCOUNT_EXPORT_COLUMN_KEYS = [
  'id',
  'ownerName',
  'name',
  'domain',
  'type',
  'industry',
  'email',
  'phone',
  'fax',
  'website',
  'noOfEmployees',
  'annualRevenue',
  'country',
  'building',
  'street',
  'city',
  'state',
  'zipCode',
  'coordinates',
  'description',
  'contactCount',
  'dealCount',
  'createdAt',
  'updatedAt',
] as const;

export type AccountExportColumnKey =
  (typeof ACCOUNT_EXPORT_COLUMN_KEYS)[number];
