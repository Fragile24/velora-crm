import { CompanyType } from '../generated/prisma/client.js';

export const COMPANY_TYPES = Object.values(CompanyType);

export const COMPANY_SORT_FIELDS = [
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

export type CompanySortField = (typeof COMPANY_SORT_FIELDS)[number];

export const COMPANY_MASS_UPDATABLE_FIELDS = [
  'type',
  'ownerId',
  'industry',
  'country',
  'city',
  'state',
] as const;

export type CompanyMassUpdatableField =
  (typeof COMPANY_MASS_UPDATABLE_FIELDS)[number];

export const COMPANY_EXPORT_COLUMN_KEYS = [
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

export type CompanyExportColumnKey =
  (typeof COMPANY_EXPORT_COLUMN_KEYS)[number];
