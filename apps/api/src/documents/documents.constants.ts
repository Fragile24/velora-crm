import type { DocumentEntityType } from '../generated/prisma/client.js';

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

export const DOCUMENT_ENTITY_TYPES: readonly DocumentEntityType[] = [
  'LEAD',
  'ACCOUNT',
  'CONTACT',
  'DEAL',
  'CAMPAIGN',
  'ACTIVITY',
];

export const DOCUMENT_ENTITY_LABELS: Record<DocumentEntityType, string> = {
  LEAD: 'Lead',
  ACCOUNT: 'Account',
  CONTACT: 'Contact',
  DEAL: 'Deal',
  CAMPAIGN: 'Campaign',
  ACTIVITY: 'Activity',
};

export const DOCUMENT_SORT_FIELDS = [
  'createdAt',
  'name',
  'sizeBytes',
  'entityType',
] as const;

export type DocumentSortField = (typeof DOCUMENT_SORT_FIELDS)[number];
