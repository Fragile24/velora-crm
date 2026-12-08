import type { Activity, ActivityType } from '../../generated/prisma/client.js';

export interface ActivityResponseDto {
  id: string;
  tenantId: string;
  contactId: string | null;
  dealId: string | null;
  type: ActivityType;
  subject: string;
  body: string | null;
  dueAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toActivityResponse(activity: Activity): ActivityResponseDto {
  return {
    id: activity.id,
    tenantId: activity.tenantId,
    contactId: activity.contactId,
    dealId: activity.dealId,
    type: activity.type,
    subject: activity.subject,
    body: activity.body,
    dueAt: activity.dueAt,
    completedAt: activity.completedAt,
    createdAt: activity.createdAt,
    updatedAt: activity.updatedAt,
  };
}
