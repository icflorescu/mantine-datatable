'use client';

import { DataTable } from '__PACKAGE__';
import { MantineThemeProvider, Stack } from '@mantine/core';
import { companies } from '~/data';
import { theme } from './theme';

const records = companies.slice(0, 3);
const columns = [{ accessor: 'name' }, { accessor: 'city' }, { accessor: 'state' }];

export function ThemeDefaultPropsExample() {
  // The documentation website already has a MantineProvider, so the theme is only applied to this example
  // with MantineThemeProvider; in your application, you'd normally pass it to your MantineProvider
  return (
    <MantineThemeProvider theme={theme}>
      <Stack>
        {/* example-start */}
        {/* This table uses the default properties from the theme... */}
        <DataTable records={records} columns={columns} />
        {/* ...while this one overrides some of them */}
        <DataTable striped={false} withColumnBorders={false} records={records} columns={columns} />
        {/* example-end */}
      </Stack>
    </MantineThemeProvider>
  );
}
