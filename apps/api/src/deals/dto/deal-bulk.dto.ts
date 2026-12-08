import type { SortOrder } from '../../common/pagination/pagination.util.js';
import type {
  DealExportColumnKey,
  DealMassUpdatableField,
  DealSortField,
} from '../deals.constants.js';
import type { DealFilterParams } from './deal-query.dto.js';

export interface BulkDealTargetDto {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export interface MassUpdateDealsDto extends BulkDealTargetDto {
  field: DealMassUpdatableField;
  value: string | null;
}

export type MassDeleteDealsDto = BulkDealTargetDto;

export interface ExportDealsDto extends BulkDealTargetDto {
  format: 'csv' | 'json';
  columns?: DealExportColumnKey[];
  sortBy?: DealSortField;
  sortOrder?: SortOrder;
}

export interface ResolvedBulkTarget {
  ids?: string[];
  filters?: DealFilterParams;
}
