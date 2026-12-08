import type {
  Account,
  Activity,
  ActivityPriority,
  ActivityStatus,
  ActivityType,
  CallDirection,
  Contact,
  Deal,
  User,
} from '../../generated/prisma/client.js';

export interface ActivityOwnerDto {
  id: string;
  name: string;
  email: string;
}

export interface ActivityAccountDto {
  id: string;
  name: string;
}

export interface ActivityContactDto {
  id: string;
  fullName: string;
  email: string;
}

export interface ActivityDealDto {
  id: string;
  title: string;
}

export interface ActivityResponseDto {
  id: string;
  tenantId: string;
  type: ActivityType;
  subject: string;
  body: string | null;
  priority: ActivityPriority;
  status: ActivityStatus;
  ownerId: string | null;
  owner: ActivityOwnerDto | null;
  accountId: string | null;
  account: ActivityAccountDto | null;
  accountName: string | null;
  contactId: string | null;
  contact: ActivityContactDto | null;
  contactName: string | null;
  dealId: string | null;
  deal: ActivityDealDto | null;
  dealTitle: string | null;
  location: string | null;
  dueAt: Date | null;
  startAt: Date | null;
  endAt: Date | null;
  durationMinutes: number | null;
  callDirection: CallDirection | null;
  callResult: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ActivityWithRelations = Activity & {
  owner?: Pick<User, 'id' | 'name' | 'email'> | null;
  account?: Pick<Account, 'id' | 'name'> | null;
  contact?: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email'> | null;
  deal?: Pick<Deal, 'id' | 'title'> | null;
};

export function toActivityResponse(
  activity: ActivityWithRelations,
): ActivityResponseDto {
  const contactName = activity.contact
    ? [activity.contact.firstName, activity.contact.lastName]
        .filter(Boolean)
        .join(' ')
    : null;

  return {
    id: activity.id,
    tenantId: activity.tenantId,
    type: activity.type,
    subject: activity.subject,
    body: activity.body,
    priority: activity.priority,
    status: activity.status,
    ownerId: activity.ownerId,
    owner: activity.owner
      ? {
          id: activity.owner.id,
          name: activity.owner.name,
          email: activity.owner.email,
        }
      : null,
    accountId: activity.accountId,
    account: activity.account
      ? { id: activity.account.id, name: activity.account.name }
      : null,
    accountName: activity.account?.name ?? null,
    contactId: activity.contactId,
    contact: activity.contact
      ? {
          id: activity.contact.id,
          fullName: contactName ?? '',
          email: activity.contact.email,
        }
      : null,
    contactName,
    dealId: activity.dealId,
    deal: activity.deal
      ? { id: activity.deal.id, title: activity.deal.title }
      : null,
    dealTitle: activity.deal?.title ?? null,
    location: activity.location,
    dueAt: activity.dueAt,
    startAt: activity.startAt,
    endAt: activity.endAt,
    durationMinutes: activity.durationMinutes,
    callDirection: activity.callDirection,
    callResult: activity.callResult,
    completedAt: activity.completedAt,
    createdAt: activity.createdAt,
    updatedAt: activity.updatedAt,
  };
}
