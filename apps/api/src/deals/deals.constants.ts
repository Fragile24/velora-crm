import { DealStage } from '../generated/prisma/client.js';

export const DEAL_STAGES = Object.values(DealStage);

export const DEAL_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'CAD',
  'AUD',
  'JPY',
  'CHF',
  'INR',
  'BRL',
  'SEK',
  'VND',
  'SGD',
] as const;

export type DealCurrency = (typeof DEAL_CURRENCIES)[number];

export const DEAL_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'title',
  'valueCents',
  'stage',
  'expectedCloseAt',
] as const;

export type DealSortField = (typeof DEAL_SORT_FIELDS)[number];

export const DEAL_MASS_UPDATABLE_FIELDS = [
  'stage',
  'ownerId',
  'expectedCloseAt',
  'currency',
] as const;

export type DealMassUpdatableField =
  (typeof DEAL_MASS_UPDATABLE_FIELDS)[number];

export const DEAL_EXPORT_COLUMN_KEYS = [
  'id',
  'ownerName',
  'title',
  'accountName',
  'contactName',
  'stage',
  'value',
  'currency',
  'expectedCloseAt',
  'description',
  'createdAt',
  'updatedAt',
] as const;

export type DealExportColumnKey = (typeof DEAL_EXPORT_COLUMN_KEYS)[number];
