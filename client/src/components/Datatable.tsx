import type { TableState } from '@fullstack-typescript-monorepo/core';
import { Box } from '@mui/material';
import {
  DataGrid,
  type DataGridProps,
  type GridColDef,
  type GridFilterModel,
  type GridPaginationModel,
  type GridSortModel,
} from '@mui/x-data-grid';
import { enUS, frFR } from '@mui/x-data-grid/locales';
import React, {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useLanguage } from '../hooks/useLanguage';
import catchError from '../utils/catchError';
import type { GlobalCsvExport } from './DatatableGlobalExport';
import DatatableToolbar from './DatatableToolbar';

export type { TableState };

export interface WithId {
  id: number;
}

declare module '@mui/x-data-grid' {
  interface ToolbarPropsOverrides {
    globalCsvExport: GlobalCsvExport;
    importMethod?: (data: FormData) => Promise<never>;
    reload: () => void;
    empty?: () => Promise<never>;
  }
}

interface DatatableProps<DataType extends WithId, Model extends WithId>
  extends Omit<DataGridProps<DataType>, 'columns' | 'rows'> {
  getter: (params: TableState) => Promise<{data: DataType[]; count: number}>;
  setter?: (id: number, data: Partial<DataType>) => Promise<Model>;
  columns: readonly GridColDef<DataType>[];
  options?: Omit<DataGridProps<DataType>, 'columns' | 'rows'>;
  globalCsvExport: GlobalCsvExport;
  importMethod?: (data: FormData) => Promise<never>;
  empty?: () => Promise<never>;
}

function Datatable<DataType extends WithId, Model extends WithId>({
  getter, columns, options, setter, globalCsvExport, importMethod, empty, ...rest
}: DatatableProps<DataType, Model>) {
  const alert = useAlert();
  const { t } = useTranslation('table');
  const { language } = useLanguage();

  const [pagination, setPagination] = useState<GridPaginationModel>({
    page: 0,
    pageSize: 10,
  });

  const [sort, setSort] = useState<GridSortModel>([]);
  const [filter, setFilter] = useState<GridFilterModel>({ items: [] });

  const [result, setResult] = useState<{data: DataType[]; count: number}>({
    data: [],
    count: 0,
  });

  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision(previous => previous + 1), []);

  const localeText = (language === 'fr' ? frFR : enUS).components.MuiDataGrid.defaultProps.localeText;

  const tableState = useMemo<TableState>(() => {
    const [order] = sort;

    return {
      page: pagination.page,
      rowsPerPage: pagination.pageSize,
      sortOrder: order?.sort ? {
        name: order.field,
        direction: order.sort,
      } : undefined,
      filters: filter.items
        .filter(item => item.operator === 'isEmpty' || item.operator === 'isNotEmpty'
          || (item.value !== undefined && item.value !== null && item.value !== ''
            && (!Array.isArray(item.value) || item.value.length > 0)))
        .map(({
          field, operator, value,
        }) => ({
          field,
          operator,
          value,
        })),
      filtersOperator: filter.logicOperator ?? 'and',
    };
  }, [filter, pagination, sort]);

  const request = useMemo(() => ({
    alert,
    getter,
    tableState,
    revision,
  }), [alert, getter, tableState, revision]);

  const [completedRequest, setCompletedRequest] = useState<typeof request>();

  useEffect(() => {
    let current = true;

    request.getter(request.tableState).then(data => {
      if (current) {
        setResult(data);
      }
    }).catch(error => {
      if (current) {
        catchError(request.alert)(error);
      }
    }).finally(() => {
      if (current) {
        setCompletedRequest(request);
      }
    });

    return () => {
      current = false;
    };
  }, [request]);

  return (
    <Box sx={{
      width: '100%',
      '& .MuiDataGrid-toolbarContainer': { flexWrap: 'wrap' },
    }}>
      <DataGrid
        autoHeight
        checkboxSelection
        disableRowSelectionExcludeModel
        columns={columns}
        rows={result.data}
        rowCount={result.count}
        localeText={localeText}
        loading={completedRequest !== request}
        paginationMode="server"
        sortingMode="server"
        filterMode="server"
        paginationModel={pagination}
        sortModel={sort}
        filterModel={filter}
        pageSizeOptions={[5, 10, 20, 50, 100]}
        onPaginationModelChange={setPagination}
        onSortModelChange={model => {
          setSort(model);
          setPagination(previous => ({
            ...previous,
            page: 0,
          }));
        }}
        onFilterModelChange={model => {
          setFilter(model);
          setPagination(previous => ({
            ...previous,
            page: 0,
          }));
        }}
        processRowUpdate={async row => {
          if (setter) {
            await setter(row.id, row);
            alert.open('success', t('updateSuccess'));
            reload();
          }

          return row;
        }}
        onProcessRowUpdateError={catchError(alert)}
        showToolbar
        slots={{ toolbar: DatatableToolbar }}
        slotProps={{
          toolbar: {
            globalCsvExport,
            importMethod,
            reload,
            empty,
          },
        }}
        {...options}
        {...rest}
      />
    </Box>
  );
}

export default Datatable;
