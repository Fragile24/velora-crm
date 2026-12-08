import type { ActivityType } from '../../generated/prisma/client.js';

export interface UpdateActivityDto {
  type?: ActivityType;
  subject?: string;
  body?: string | null;
  dueAt?: string | null;
  completedAt?: string | null;
}
