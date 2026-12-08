import type { SortOrder } from '../../common/pagination/pagination.util.js';
import type {
  CompanyExportColumnKey,
  CompanyMassUpdatableField,
  CompanySortField,
} from '../companies.constants.js';
import type { CompanyFilterParams } from './company-query.dto.js';

export interface BulkCompanyTargetDto {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export interface MassUpdateCompaniesDto extends BulkCompanyTargetDto {
  field: CompanyMassUpdatableField;
  value: string | null;
}

export type MassDeleteCompaniesDto = BulkCompanyTargetDto;

export interface ExportCompaniesDto extends BulkCompanyTargetDto {
  format: 'csv' | 'json';
  columns?: CompanyExportColumnKey[];
  sortBy?: CompanySortField;
  sortOrder?: SortOrder;
}

export interface ResolvedBulkTarget {
  ids?: string[];
  filters?: CompanyFilterParams;
}
