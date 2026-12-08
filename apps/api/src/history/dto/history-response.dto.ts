import type {
  HistoryAction,
  HistoryEntityType,
} from '../../generated/prisma/client.js';
import type { HistoryChange } from '../history.types.js';

export interface HistoryActorDto {
  id: string | null;
  name: string | null;
  email: string | null;
}

export interface HistoryEntryDto {
  id: string;
  entityType: HistoryEntityType;
  entityId: string;
  action: HistoryAction;
  actor: HistoryActorDto | null;
  changes: HistoryChange[];
  isBulk: boolean;
  createdAt: Date;
}

export interface HistoryListResponseDto {
  items: HistoryEntryDto[];
  total: number;
}
