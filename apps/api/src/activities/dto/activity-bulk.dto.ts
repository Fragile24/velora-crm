import type { SortOrder } from '../../common/pagination/pagination.util.js';
import type {
  ActivityExportColumnKey,
  ActivityMassUpdatableField,
  ActivitySortField,
} from '../activities.constants.js';
import type { ActivityFilterParams } from './activity-query.dto.js';

export interface BulkActivityTargetDto {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export interface MassUpdateActivitiesDto extends BulkActivityTargetDto {
  field: ActivityMassUpdatableField;
  value: string | null;
}

export type MassDeleteActivitiesDto = BulkActivityTargetDto;

export interface ExportActivitiesDto extends BulkActivityTargetDto {
  format: 'csv' | 'json';
  columns?: ActivityExportColumnKey[];
  sortBy?: ActivitySortField;
  sortOrder?: SortOrder;
}

export interface ResolvedBulkTarget {
  ids?: string[];
  filters?: ActivityFilterParams;
}
