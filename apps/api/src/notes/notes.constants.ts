import type { NoteEntityType } from '../generated/prisma/client.js';

export const NOTE_ENTITY_TYPES: readonly NoteEntityType[] = [
  'LEAD',
  'ACCOUNT',
  'CONTACT',
  'DEAL',
  'CAMPAIGN',
  'ACTIVITY',
];

export const NOTE_ENTITY_LABELS: Record<NoteEntityType, string> = {
  LEAD: 'Lead',
  ACCOUNT: 'Account',
  CONTACT: 'Contact',
  DEAL: 'Deal',
  CAMPAIGN: 'Campaign',
  ACTIVITY: 'Activity',
};

export const NOTE_MAX_HTML_LENGTH = 200_000;
