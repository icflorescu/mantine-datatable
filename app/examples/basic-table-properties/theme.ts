import type { DataTableProps } from '__PACKAGE__';
import { createTheme } from '@mantine/core';

export const theme = createTheme({
  components: {
    DataTable: {
      defaultProps: {
        withTableBorder: true,
        borderRadius: 'sm',
        withColumnBorders: true,
        striped: true,
        highlightOnHover: true,
        verticalSpacing: 'xs',
        noRecordsText: 'Nothing to show',
      } satisfies Partial<DataTableProps>,
    },
  },
});
