import type { SortOrder } from '../../common/pagination/pagination.util.js';
import type {
  LeadExportColumnKey,
  LeadMassUpdatableField,
  LeadSortField,
} from '../leads.constants.js';
import type { LeadFilterParams } from './lead-query.dto.js';

export interface BulkLeadTargetDto {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export interface MassUpdateLeadsDto extends BulkLeadTargetDto {
  field: LeadMassUpdatableField;
  value: string | boolean | null;
}

export type MassDeleteLeadsDto = BulkLeadTargetDto;

export interface MassEmailLeadsDto extends BulkLeadTargetDto {
  subject: string;
  body: string;
  sentById?: string;
}

export interface ExportLeadsDto extends BulkLeadTargetDto {
  format: 'csv' | 'json';
  columns?: LeadExportColumnKey[];
  sortBy?: LeadSortField;
  sortOrder?: SortOrder;
}

export interface ResolvedBulkTarget {
  ids?: string[];
  filters?: LeadFilterParams;
}
