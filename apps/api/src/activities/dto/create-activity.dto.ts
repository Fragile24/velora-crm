import type { ActivityType } from '../../generated/prisma/client.js';

export interface CreateActivityDto {
  type?: ActivityType;
  subject: string;
  body?: string;
  dueAt?: string;
  contactId?: string;
  dealId?: string;
}
