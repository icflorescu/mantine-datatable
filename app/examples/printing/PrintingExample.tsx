'use client';

import { DataTable, type DataTableColumn } from '__PACKAGE__';
import { useState } from 'react';
import { type Employee, employees } from '~/data';

const records = employees.slice(0, 200);

const columns: DataTableColumn<Employee>[] = [
  { accessor: 'firstName', footer: `${records.length} employees` },
  { accessor: 'lastName' },
  { accessor: 'email' },
  { accessor: 'department.name', title: 'Department' },
];

export function PrintingExample({ pinned, selectable }: { pinned: boolean; selectable: boolean }) {
  const [selectedRecords, setSelectedRecords] = useState<Employee[]>([]);

  return (
    <DataTable
      height={500}
      withTableBorder
      withColumnBorders
      striped
      records={records}
      columns={columns}
      pinFirstColumn={pinned}
      pinLastColumn={pinned}
      selectedRecords={selectable ? selectedRecords : undefined}
      onSelectedRecordsChange={selectable ? setSelectedRecords : undefined}
    />
  );
}
