export interface TableState {
  page: number;
  rowsPerPage: number;
  sortOrder?: {name: string; direction: 'asc' | 'desc'};
  filters: {field: string; operator: string; value?: unknown}[];
  filtersOperator: 'or' | 'and';
}
