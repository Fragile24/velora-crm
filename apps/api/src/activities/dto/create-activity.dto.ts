import type {
  ActivityPriority,
  ActivityStatus,
  CallDirection,
} from '../../generated/prisma/client.js';

export interface CreateActivityDto {
  accountId?: string | null;
  contactId?: string | null;
  dealId?: string | null;
  ownerId?: string | null;
  subject: string;
  body?: string | null;
  priority?: ActivityPriority;
  status?: ActivityStatus;
  location?: string | null;
  dueAt?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  durationMinutes?: number | null;
  callDirection?: CallDirection | null;
  callResult?: string | null;
  completedAt?: string | null;
}

export type UpdateActivityDto = Partial<CreateActivityDto>;
