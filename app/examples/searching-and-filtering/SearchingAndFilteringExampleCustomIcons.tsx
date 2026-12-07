'use client';

import { DataTable } from '__PACKAGE__';
import { TextInput } from '@mantine/core';
import { IconFilter2, IconFilter2Check, IconSearch } from '@tabler/icons-react';
import { useState } from 'react';
import { companies } from '~/data';

export function SearchingAndFilteringExampleCustomIcons() {
  const [query, setQuery] = useState('');
  const records = companies.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <DataTable
      height={300}
      withTableBorder
      withColumnBorders
      records={records}
      columns={[
        {
          accessor: 'name',
          filter: (
            <TextInput
              label="Companies"
              description="Show companies whose names include the specified text"
              placeholder="Search companies..."
              leftSection={<IconSearch size={16} />}
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
            />
          ),
          filtering: query !== '',
        },
        { accessor: 'streetAddress' },
        { accessor: 'city' },
        { accessor: 'state' },
      ]}
      filterIcons={{
        unfiltered: <IconFilter2 size={14} />,
        filtered: <IconFilter2Check size={14} />,
      }}
    />
  );
}
