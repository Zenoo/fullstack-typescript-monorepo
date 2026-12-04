import { Box, Tooltip } from '@mui/material';
import { GridEditInputCell, type GridEditInputCellProps } from '@mui/x-data-grid';

export default function ValidatedCell({ params }: {params: GridEditInputCellProps}) {
  const { error } = params;

  return (
    <Tooltip
      open={Boolean(error)}
      title={typeof error === 'string' ? error : ''}
      slotProps={{
        tooltip: {
          sx: {
            bgcolor: 'error.main',
            color: 'error.contrastText',
          },
        },
      }}
    >
      <Box><GridEditInputCell {...params} /></Box>
    </Tooltip>
  );
}
