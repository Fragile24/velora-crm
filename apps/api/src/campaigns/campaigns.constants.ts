import { CampaignStatus, CampaignType } from '../generated/prisma/client.js';

export const CAMPAIGN_TYPES = Object.values(CampaignType);
export const CAMPAIGN_STATUSES = Object.values(CampaignStatus);

export const CAMPAIGN_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'name',
  'type',
  'status',
  'startDate',
  'endDate',
  'budget',
  'expectedRevenue',
] as const;

export type CampaignSortField = (typeof CAMPAIGN_SORT_FIELDS)[number];

export const CAMPAIGN_MASS_UPDATABLE_FIELDS = [
  'status',
  'type',
  'ownerId',
  'startDate',
  'endDate',
] as const;

export type CampaignMassUpdatableField =
  (typeof CAMPAIGN_MASS_UPDATABLE_FIELDS)[number];

export const CAMPAIGN_EXPORT_COLUMN_KEYS = [
  'id',
  'ownerName',
  'name',
  'type',
  'status',
  'startDate',
  'endDate',
  'budget',
  'expectedRevenue',
  'description',
  'createdAt',
  'updatedAt',
] as const;

export type CampaignExportColumnKey =
  (typeof CAMPAIGN_EXPORT_COLUMN_KEYS)[number];
