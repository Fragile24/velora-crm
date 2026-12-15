export type HistoryChangeKind = 'text' | 'date' | 'datetime';

export interface HistoryField<T> {
  key: string;
  label: string;
  kind?: HistoryChangeKind;
  get: (record: T) => unknown;
  compare?: (record: T) => unknown;
}

export interface HistoryChange {
  field: string;
  label: string;
  kind: HistoryChangeKind;
  from: string | null;
  to: string | null;
}
