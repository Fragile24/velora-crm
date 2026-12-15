import { HistoryEntityType } from '../generated/prisma/client.js';

export const HISTORY_ENTITY_LABELS: Record<HistoryEntityType, string> = {
  LEAD: 'lead',
  ACCOUNT: 'account',
  CONTACT: 'contact',
  DEAL: 'deal',
  CAMPAIGN: 'campaign',
  ACTIVITY: 'record',
};

export const HISTORY_DEFAULT_LIMIT = 200;
export const HISTORY_MAX_LIMIT = 500;
export const HISTORY_WRITE_BATCH_SIZE = 500;

export const ENUM_LABELS: Record<string, string> = {
  // Account types
  ANALYST: 'Analyst',
  COMPETITOR: 'Competitor',
  CUSTOMER: 'Customer',
  DISTRIBUTOR: 'Distributor',
  INTEGRATOR: 'Integrator',
  INVESTOR: 'Investor',
  PARTNER: 'Partner',
  PRESS: 'Press',
  PROSPECT: 'Prospect',
  RESELLER: 'Reseller',
  VENDOR: 'Vendor',
  OTHER: 'Other',

  // Activity priorities, statuses and call directions
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  WAITING: 'Waiting',
  DEFERRED: 'Deferred',
  CANCELLED: 'Cancelled',
  INBOUND: 'Inbound',
  OUTBOUND: 'Outbound',

  // Remarks and campaign statuses
  PLANNED: 'Planned',
  INACTIVE: 'Inactive',

  // Lead sources
  ADVERTISEMENT: 'Advertisement',
  COLD_CALL: 'Cold Call',
  EMPLOYEE_REFERRAL: 'Employee Referral',
  EXTERNAL_REFERRAL: 'External Referral',
  ONLINE_STORE: 'Online Store',
  PUBLIC_RELATIONS: 'Public Relations',
  SALES_EMAIL_ALIAS: 'Sales Email Alias',
  SEMINAR_PARTNER: 'Seminar Partner',
  INTERNAL_SEMINAR: 'Internal Seminar',
  TRADE_SHOW: 'Trade Show',
  WEB_DOWNLOAD: 'Web Download',
  WEB_RESEARCH: 'Web Research',
  CHAT: 'Chat',
  WEBSITE: 'Website',

  // Lead statuses
  NEW: 'New',
  ATTEMPTED_TO_CONTACT: 'Attempted to Contact',
  CONTACT_IN_FUTURE: 'Contact in Future',
  CONTACTED: 'Contacted',
  PRE_QUALIFIED: 'Pre-Qualified',
  NOT_CONTACTED: 'Not Contacted',
  NOT_QUALIFIED: 'Not Qualified',
  LOST_LEAD: 'Lost Lead',
  JUNK_LEAD: 'Junk Lead',

  // Lead ratings
  ACQUIRED: 'Acquired',
  ACTIVE: 'Active',
  MARKET_FAILED: 'Market Failed',
  PROJECT_CANCELLED: 'Project Cancelled',
  SHUT_DOWN: 'Shut Down',
  HOT: 'Hot',
  WARM: 'Warm',
  COLD: 'Cold',

  // Deal stages
  LEAD: 'Lead',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',

  // Campaign types
  EMAIL: 'Email',
  SOCIAL: 'Social',
  WEBINAR: 'Webinar',
  EVENT: 'Event',
  DIRECT_MAIL: 'Direct Mail',
  TELEMARKETING: 'Telemarketing',
};

export function enumLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  if (ENUM_LABELS[value]) return ENUM_LABELS[value];
  return value.includes('_')
    ? value
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase())
    : value;
}

export function fullName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
): string | null {
  const name = [firstName, lastName].filter(Boolean).join(' ').trim();
  return name || null;
}

export function avatarLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return value.startsWith('data:') ? 'Uploaded image' : value;
}
