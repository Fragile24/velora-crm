import type { SortOrder } from '../../common/pagination/pagination.util.js';
import type {
  AccountExportColumnKey,
  AccountMassUpdatableField,
  AccountSortField,
} from '../accounts.constants.js';
import type { AccountFilterParams } from './account-query.dto.js';

export interface BulkAccountTargetDto {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export interface MassUpdateAccountsDto extends BulkAccountTargetDto {
  field: AccountMassUpdatableField;
  value: string | null;
}

export type MassDeleteAccountsDto = BulkAccountTargetDto;

export interface ExportAccountsDto extends BulkAccountTargetDto {
  format: 'csv' | 'json';
  columns?: AccountExportColumnKey[];
  sortBy?: AccountSortField;
  sortOrder?: SortOrder;
}

export interface ResolvedBulkTarget {
  ids?: string[];
  filters?: AccountFilterParams;
}
