import {
  Box,
  createTheme,
  DirectionProvider,
  MantineProvider,
  type MantineTheme,
  type MantineThemeOverride,
} from '@mantine/core';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import {
  DataTable,
  type DataTableColorProps,
  type DataTableColumn,
  type DataTableColumnProps,
  type DataTableLoaderProps,
  type DataTablePageSizeSelectorProps,
  type DataTableProps,
  type DataTableScrollProps,
  type DataTableSortStatus,
  useDataTableColumns,
} from '../package/index';
import { columns, type Person, people, renderDataTable } from './utils';

// Vitest's role engine only maps `<th>` elements to `columnheader` when they have a `scope` attribute,
// so header cells are located by their text inside `<thead>` instead
const headers = () => Array.from(document.querySelectorAll('thead th'), (th) => th.textContent);
const header = (name: string) => page.getByRole('rowgroup').first().getByText(name, { exact: true });

// Body rows only (rows inside `<tbody>` that contain data cells)
const bodyRows = () =>
  page
    .getByRole('row')
    .all()
    .filter((r) => r.element().closest('tbody') && r.element().querySelector('td'));

const cellTexts = (columnIndex: number) =>
  bodyRows().map((r) => r.element().querySelectorAll('td')[columnIndex]?.textContent);

function SortableTable({ onChange }: { onChange?: (s: DataTableSortStatus<Person>) => void }) {
  const [sortStatus, setSortStatus] = useState<DataTableSortStatus<Person>>({
    columnAccessor: 'firstName',
    direction: 'asc',
  });
  const records = [...people].sort((a, b) => {
    const key = sortStatus.columnAccessor as 'firstName' | 'age';
    const result = a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0;
    return sortStatus.direction === 'asc' ? result : -result;
  });
  return (
    <MantineProvider>
      <DataTable
        records={records}
        columns={[
          { accessor: 'firstName', sortable: true },
          { accessor: 'age', sortable: true },
        ]}
        sortStatus={sortStatus}
        onSortStatusChange={(s) => {
          onChange?.(s);
          setSortStatus(s);
        }}
      />
    </MantineProvider>
  );
}

function SelectableTable({
  isRecordSelectable,
  selectionTrigger,
  onRecordCheckboxChange,
  onAllRecordsCheckboxChange,
}: {
  isRecordSelectable?: (record: Person) => boolean;
  selectionTrigger?: 'checkbox' | 'cell';
  onRecordCheckboxChange?: () => void;
  onAllRecordsCheckboxChange?: () => void;
}) {
  const [selectedRecords, setSelectedRecords] = useState<Person[]>([]);
  return (
    <MantineProvider>
      <DataTable
        records={people}
        columns={columns}
        selectedRecords={selectedRecords}
        onSelectedRecordsChange={setSelectedRecords}
        isRecordSelectable={isRecordSelectable}
        selectionTrigger={selectionTrigger}
        selectionCheckboxProps={onRecordCheckboxChange ? { onChange: onRecordCheckboxChange } : undefined}
        allRecordsSelectionCheckboxProps={
          onAllRecordsCheckboxChange
            ? { 'aria-label': 'Select all records', onChange: onAllRecordsCheckboxChange }
            : undefined
        }
      />
      <output data-testid="selection">{selectedRecords.map((r) => r.id).join(',')}</output>
    </MantineProvider>
  );
}

// Toggleable columns, with the `lastName` one (defined in the middle of the columns) added at runtime
const dynamicColumns = columns.map((c) => ({ ...c, toggleable: true }));

function DynamicColumnsTable({ storeColumnsKey }: { storeColumnsKey: string }) {
  const [tableColumns, setTableColumns] = useState(() => dynamicColumns.filter((c) => c.accessor !== 'lastName'));
  const { effectiveColumns } = useDataTableColumns({ key: storeColumnsKey, columns: tableColumns });
  return (
    <MantineProvider>
      <button type="button" onClick={() => setTableColumns(dynamicColumns)}>
        Add last name
      </button>
      <DataTable records={people} columns={effectiveColumns} storeColumnsKey={storeColumnsKey} />
    </MantineProvider>
  );
}

// Same as above, but the column defined after the one added at runtime is pinned right
const pinnedDynamicColumns: DataTableColumn<Person>[] = [
  { accessor: 'firstName', toggleable: true },
  { accessor: 'age', toggleable: true },
  { accessor: 'lastName', toggleable: true },
  { accessor: 'address.city', title: 'City', toggleable: true, pinned: 'right' },
];

function DynamicPinnedColumnsTable({ storeColumnsKey }: { storeColumnsKey: string }) {
  const [tableColumns, setTableColumns] = useState(() => pinnedDynamicColumns.filter((c) => c.accessor !== 'lastName'));
  const { effectiveColumns } = useDataTableColumns({ key: storeColumnsKey, columns: tableColumns });
  return (
    <MantineProvider>
      <button type="button" onClick={() => setTableColumns(pinnedDynamicColumns)}>
        Add last name
      </button>
      <DataTable records={people} columns={effectiveColumns} storeColumnsKey={storeColumnsKey} />
    </MantineProvider>
  );
}

function PaginatedTable() {
  const [pageNumber, setPageNumber] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(2);
  const from = (pageNumber - 1) * recordsPerPage;
  return (
    <MantineProvider>
      <DataTable
        records={people.slice(from, from + recordsPerPage)}
        columns={columns}
        totalRecords={people.length}
        recordsPerPage={recordsPerPage}
        page={pageNumber}
        onPageChange={setPageNumber}
        recordsPerPageOptions={[2, 5]}
        onRecordsPerPageChange={(n) => {
          setRecordsPerPage(n);
          setPageNumber(1);
        }}
      />
    </MantineProvider>
  );
}

describe('rendering', () => {
  test('renders humanized column titles and nested accessor values', async () => {
    await renderDataTable();
    await expect.element(header('First name')).toBeVisible();
    expect(headers()).toEqual(['First name', 'Last name', 'Age', 'City']);
    expect(bodyRows()).toHaveLength(people.length);
    expect(cellTexts(3)).toEqual(people.map((p) => p.address.city));
  });

  test('uses custom render functions', async () => {
    await renderDataTable({
      columns: [{ accessor: 'name', render: ({ firstName, lastName }) => `${lastName}, ${firstName}` }],
    });
    await expect.element(page.getByRole('cell', { name: 'Lovelace, Ada' })).toBeVisible();
  });

  test('does not render hidden columns', async () => {
    await renderDataTable({ columns: [...columns.slice(0, 2), { accessor: 'age', hidden: true }] });
    await expect.element(header('First name')).toBeVisible();
    expect(headers()).toEqual(['First name', 'Last name']);
    expect(bodyRows()[0].element().querySelectorAll('td')).toHaveLength(2);
  });

  test('omits the header when noHeader is set', async () => {
    await renderDataTable({ noHeader: true });
    await expect.element(page.getByRole('cell', { name: 'Ada' })).toBeVisible();
    expect(headers()).toEqual([]);
  });

  test('renders a footer when columns define one', async () => {
    await renderDataTable({
      columns: [...columns.slice(0, 2), { accessor: 'age', footer: `Total: ${people.length}` }],
    });
    await expect.element(page.getByText(`Total: ${people.length}`)).toBeVisible();
  });

  test('renders column groups', async () => {
    await renderDataTable({
      columns: undefined,
      groups: [
        { id: 'name', columns: columns.slice(0, 2) },
        { id: 'other', title: 'Other info', columns: columns.slice(2) },
      ],
    });
    await expect.element(header('Other info')).toBeVisible();
    await expect.element(header('Name')).toBeVisible();
    await expect.element(header('City')).toBeVisible();
  });
});

describe('empty state', () => {
  test('shows the default empty state text when there are no records', async () => {
    await renderDataTable({ records: [] });
    await expect.element(page.getByText('No records')).toBeVisible();
  });

  test('shows a custom noRecordsText', async () => {
    await renderDataTable({ records: [], noRecordsText: 'Nothing to see here' });
    await expect.element(page.getByText('Nothing to see here')).toBeVisible();
  });

  test('does not show the empty state while fetching', async () => {
    await renderDataTable({ records: [], fetching: true });
    await expect.element(page.getByText('No records')).toBeInTheDocument();
    const emptyState = page.getByText('No records').element().closest('.mantine-datatable-empty-state')!;
    expect(emptyState.hasAttribute('data-active')).toBe(false);
    expect(getComputedStyle(emptyState).opacity).toBe('0');
  });
});

describe('sorting', () => {
  test('marks the sorted column and toggles direction when clicking its header', async () => {
    await render(<SortableTable />);
    await expect.element(page.getByRole('img', { name: 'Sorted ascending' })).toBeVisible();
    expect(cellTexts(0)).toEqual(['Ada', 'Alan', 'Grace', 'Linus', 'Margaret']);

    await page.getByRole('button', { name: /First name/ }).click();
    await expect.element(page.getByRole('img', { name: 'Sorted descending' })).toBeVisible();
    expect(cellTexts(0)).toEqual(['Margaret', 'Linus', 'Grace', 'Alan', 'Ada']);
  });

  test('sorts by another column, keeping the current direction', async () => {
    const onChange = vi.fn();
    await render(<SortableTable onChange={onChange} />);
    await page.getByRole('button', { name: /Age/ }).click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ columnAccessor: 'age', direction: 'asc' }));
    await expect.element(page.getByRole('img', { name: 'Not sorted' })).toBeVisible();
    expect(cellTexts(1)).toEqual(['36', '41', '56', '85', '89']);
  });

  test('sorts with the keyboard', async () => {
    await render(<SortableTable />);
    (page.getByRole('button', { name: /First name/ }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('img', { name: 'Sorted descending' })).toBeVisible();
  });

  test('sorts with the Space key without scrolling the page', async () => {
    const onChange = vi.fn();
    await render(<SortableTable onChange={onChange} />);
    const sortButton = page.getByRole('button', { name: /First name/ }).element() as HTMLElement;
    sortButton.focus();
    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    sortButton.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ columnAccessor: 'firstName', direction: 'desc' })
    );
    await expect.element(page.getByRole('img', { name: 'Sorted descending' })).toBeVisible();
  });

  test('does not sort when a key is pressed on a control nested in the header cell', async () => {
    const onChange = vi.fn();
    await renderDataTable({
      columns: [{ accessor: 'firstName', sortable: true, toggleable: true }],
      storeColumnsKey: 'sort-nested-controls-test',
      sortStatus: { columnAccessor: 'firstName', direction: 'asc' },
      onSortStatusChange: onChange,
    });
    const nested = document.querySelector('thead th button') as HTMLElement;
    for (const key of [' ', 'Enter']) {
      nested.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    }
    expect(onChange).not.toHaveBeenCalled();
  });

  test('exposes the sort direction with aria-sort on the sorted column header only (#874)', async () => {
    await render(<SortableTable />);
    const headerCell = (name: string) => header(name).element().closest('th')!;
    await expect.element(headerCell('First name')).toHaveAttribute('aria-sort', 'ascending');
    expect(headerCell('Age')).not.toHaveAttribute('aria-sort');

    // clicking anywhere in the header cell, not just its title, still sorts
    await page.getByRole('img', { name: 'Sorted ascending' }).click();
    await expect.element(headerCell('First name')).toHaveAttribute('aria-sort', 'descending');

    await page.getByRole('button', { name: 'Age' }).click();
    await expect.element(headerCell('Age')).toHaveAttribute('aria-sort', 'descending');
    expect(headerCell('First name')).not.toHaveAttribute('aria-sort');
  });

  test('does not set aria-sort on a column that is not sortable (#874)', async () => {
    await renderDataTable({
      columns: [{ accessor: 'firstName' }, { accessor: 'age', sortable: true }],
      sortStatus: { columnAccessor: 'firstName', direction: 'asc' },
      onSortStatusChange: vi.fn(),
    });
    expect(header('First name').element().closest('th')).not.toHaveAttribute('aria-sort');
  });

  test('keeps the column header role of sortable header cells, without nesting other controls in the sort button (#874)', async () => {
    await renderDataTable({
      columns: [{ accessor: 'firstName', sortable: true, toggleable: true, filter: 'First name filter' }],
      sortStatus: { columnAccessor: 'firstName', direction: 'asc' },
      onSortStatusChange: vi.fn(),
    });
    const sortButton = page.getByRole('button', { name: 'First name', exact: true });
    await expect.element(sortButton).toBeVisible();
    expect(sortButton.element()).toHaveAttribute('tabindex', '0');
    expect(sortButton.element().querySelector('button, [tabindex]')).toBeNull();

    const headerCell = sortButton.element().closest('th')!;
    expect(headerCell).not.toHaveAttribute('role');
    expect(headerCell).not.toHaveAttribute('tabindex');
    expect(page.getByRole('button', { name: 'Filter First name' }).element().closest('th')).toBe(headerCell);
  });

  test('uses custom sort labels, falling back to the defaults for omitted ones', async () => {
    await renderDataTable({
      columns: [
        { accessor: 'firstName', sortable: true },
        { accessor: 'age', sortable: true },
      ],
      sortStatus: { columnAccessor: 'firstName', direction: 'desc' },
      onSortStatusChange: vi.fn(),
      sortLabels: { descending: 'Trié par ordre décroissant', unsorted: 'Non trié' },
    });
    await expect.element(page.getByRole('img', { name: 'Trié par ordre décroissant' })).toBeVisible();
    await expect.element(page.getByRole('img', { name: 'Non trié' })).toBeVisible();
    await expect.element(page.getByRole('img', { name: 'Sorted descending' })).not.toBeInTheDocument();
  });
});

describe('selection', () => {
  const selection = () => page.getByTestId('selection');
  const selectAll = () => page.getByRole('checkbox', { name: 'Select all records' });
  const selectRecord = (n: number) => page.getByRole('checkbox', { name: `Select record ${n}` });

  test('selects and deselects individual records', async () => {
    await render(<SelectableTable />);
    await selectRecord(2).click();
    await selectRecord(4).click();
    await expect.element(selection()).toHaveTextContent('2,4');
    await expect.element(selectAll()).toBePartiallyChecked();
    await selectRecord(2).click();
    await expect.poll(() => selection().element().textContent).toBe('4');
  });

  test('selects and deselects all records', async () => {
    await render(<SelectableTable />);
    await selectAll().click();
    await expect.element(selection()).toHaveTextContent('1,2,3,4,5');
    await expect.element(selectAll()).toBeChecked();
    await selectAll().click();
    await expect.element(selection()).toBeEmptyDOMElement();
  });

  test('selects a range of records with Shift+click', async () => {
    await render(<SelectableTable />);
    await selectRecord(1).click();
    await userEvent.keyboard('{Shift>}');
    await selectRecord(4).click();
    await userEvent.keyboard('{/Shift}');
    await expect.element(selection()).toHaveTextContent('1,2,3,4');
  });

  test('respects isRecordSelectable', async () => {
    await render(<SelectableTable isRecordSelectable={(r) => r.age < 80} />);
    await expect.element(selectRecord(3)).toBeDisabled();
    await selectAll().click();
    await expect.element(selection()).toHaveTextContent('1,2,4');
    await expect.element(selectAll()).toBeChecked();
  });

  test.each([
    { name: 'no records', props: { records: [] } },
    { name: 'no selectable records', props: { records: people.slice(2), isRecordSelectable: () => false } },
  ])(
    'leaves the header checkbox unchecked with $name, when a record of another page is selected',
    async ({ props }) => {
      await renderDataTable({ ...props, selectedRecords: [people[0]], onSelectedRecordsChange: () => {} });
      await expect.element(page.getByRole('checkbox').first()).not.toBeChecked();
    }
  );

  test('selects records by clicking the selector cell when selectionTrigger is "cell"', async () => {
    await render(<SelectableTable selectionTrigger="cell" />);
    const checkbox = selectRecord(3).element();
    (checkbox.closest('td') as HTMLElement).click();
    await expect.poll(() => selection().element().textContent).toBe('3');
  });

  test('selects a range of records with Shift+click on the selector cells when selectionTrigger is "cell"', async () => {
    await render(<SelectableTable selectionTrigger="cell" />);
    const cell = (n: number) => selectRecord(n).element().closest('td') as HTMLElement;
    cell(1).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await expect.poll(() => selection().element().textContent).toBe('1');
    cell(4).dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    await expect.poll(() => selection().element().textContent).toBe('1,2,3,4');
  });

  test('clicking a selector cell behaves like clicking its checkbox when selectionTrigger is "cell"', async () => {
    const onRecordCheckboxChange = vi.fn();
    const onAllRecordsCheckboxChange = vi.fn();
    await render(
      <SelectableTable
        selectionTrigger="cell"
        onRecordCheckboxChange={onRecordCheckboxChange}
        onAllRecordsCheckboxChange={onAllRecordsCheckboxChange}
      />
    );
    (selectAll().element().closest('th') as HTMLElement).click();
    await expect.element(selectAll()).toBeChecked();
    expect(onAllRecordsCheckboxChange).toHaveBeenCalledTimes(1);
    (selectRecord(2).element().closest('td') as HTMLElement).click();
    await expect.element(selectRecord(2)).not.toBeChecked();
    expect(onRecordCheckboxChange).toHaveBeenCalledTimes(1);
  });

  const selectorCells = () =>
    [
      document.querySelector('.mantine-datatable-header-selector-cell'),
      document.querySelector('.mantine-datatable-row-selector-cell'),
    ] as HTMLElement[];

  test('selection cells use the default table spacing', async () => {
    await renderDataTable({ selectedRecords: [], onSelectedRecordsChange: () => {} });
    for (const cell of selectorCells()) {
      const style = getComputedStyle(cell);
      const shadow = getComputedStyle(cell, '::after');
      const checkbox = cell.querySelector('input[type="checkbox"]')!;
      expect(style.boxSizing).toBe('content-box');
      expect(style.width).toBe('20px');
      expect(style.width).toBe(getComputedStyle(checkbox).width);
      expect(style.paddingTop).toBe('7px');
      expect(style.paddingLeft).toBe('10px');
      expect(shadow.width).toBe('10px');
      expect(shadow.right).toBe('-10px');
    }
  });

  test('selection cells and their shadows follow custom table spacing', async () => {
    await renderDataTable({
      selectedRecords: [],
      onSelectedRecordsChange: () => {},
      horizontalSpacing: 'xl',
      verticalSpacing: 'lg',
    });
    for (const cell of selectorCells()) {
      const style = getComputedStyle(cell);
      const shadow = getComputedStyle(cell, '::after');
      expect(style.width).toBe('20px');
      expect(style.paddingTop).toBe('20px');
      expect(style.paddingLeft).toBe('32px');
      expect(shadow.width).toBe('32px');
      expect(shadow.right).toBe('-32px');
    }
  });

  test('selection cells follow the selection checkbox size', async () => {
    await renderDataTable({
      selectedRecords: [],
      onSelectedRecordsChange: () => {},
      selectionCheckboxProps: { size: 'xs' },
    });
    for (const cell of selectorCells()) {
      expect(getComputedStyle(cell).width).toBe('16px');
    }
  });

  test('selection cells fit the largest of the header and row checkboxes', async () => {
    await renderDataTable({
      selectedRecords: [],
      onSelectedRecordsChange: () => {},
      selectionCheckboxProps: { size: 'xs' },
      allRecordsSelectionCheckboxProps: { size: 'lg' },
    });
    for (const cell of selectorCells()) {
      expect(getComputedStyle(cell).width).toBe('30px');
    }
  });
});

describe('pagination', () => {
  test('shows the pagination text and navigates between pages', async () => {
    await render(<PaginatedTable />);
    await expect.element(page.getByText('1 - 2 / 5')).toBeVisible();
    expect(cellTexts(0)).toEqual(['Ada', 'Alan']);

    await page.getByRole('button', { name: 'Next page' }).click();
    await expect.element(page.getByText('3 - 4 / 5')).toBeVisible();
    expect(cellTexts(0)).toEqual(['Grace', 'Linus']);

    await page.getByRole('button', { name: '3', exact: true }).click();
    await expect.element(page.getByText('5 - 5 / 5')).toBeVisible();
    expect(cellTexts(0)).toEqual(['Margaret']);
    await expect.element(page.getByRole('button', { name: 'Next page' })).toBeDisabled();

    await page.getByRole('button', { name: 'Previous page' }).click();
    await expect.element(page.getByText('3 - 4 / 5')).toBeVisible();
  });

  test('changes the number of records per page', async () => {
    await render(<PaginatedTable />);
    await page.getByRole('button', { name: '2', exact: true }).first().click();
    await page.getByRole('menuitem', { name: '5' }).click();
    await expect.element(page.getByText('1 - 5 / 5')).toBeVisible();
    expect(bodyRows()).toHaveLength(5);
  });

  test('does not show pagination without records', async () => {
    await renderDataTable({
      records: [],
      page: 1,
      onPageChange: () => undefined,
      totalRecords: 0,
      recordsPerPage: 10,
    });
    await expect.element(page.getByText('No records')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Next page' })).not.toBeInTheDocument();
  });
});

describe('row & cell interaction', () => {
  test('calls onRowClick with the record and its index', async () => {
    const onRowClick = vi.fn();
    await renderDataTable({ onRowClick });
    await page.getByRole('cell', { name: 'Grace' }).click();
    expect(onRowClick).toHaveBeenCalledOnce();
    expect(onRowClick).toHaveBeenCalledWith(expect.objectContaining({ record: people[2], index: 2 }));
  });

  test('calls onCellClick with the record, column and column index', async () => {
    const onCellClick = vi.fn();
    await renderDataTable({ onCellClick });
    await page.getByRole('cell', { name: 'Hopper' }).click();
    expect(onCellClick).toHaveBeenCalledWith(
      expect.objectContaining({
        record: people[2],
        index: 2,
        columnIndex: 1,
        column: expect.objectContaining({ accessor: 'lastName' }),
      })
    );
  });

  test('calls onRowDoubleClick and onRowContextMenu', async () => {
    const onRowDoubleClick = vi.fn();
    const onRowContextMenu = vi.fn();
    await renderDataTable({ onRowDoubleClick, onRowContextMenu });
    await page.getByRole('cell', { name: 'Alan' }).dblClick();
    expect(onRowDoubleClick).toHaveBeenCalledWith(expect.objectContaining({ record: people[1], index: 1 }));
    await page.getByRole('cell', { name: 'Linus' }).click({ button: 'right' });
    expect(onRowContextMenu).toHaveBeenCalledWith(expect.objectContaining({ record: people[3], index: 3 }));
  });
});

describe('row expansion', () => {
  const content = ({ record, collapse }: { record: Person; collapse: () => void }) => (
    <div>
      <span>{`Details for ${record.firstName}`}</span>
      <button type="button" onClick={collapse}>
        Collapse {record.firstName}
      </button>
    </div>
  );

  test('expands a row when clicking it and collapses it on a second click', async () => {
    await renderDataTable({ rowExpansion: { content } });
    await expect.element(page.getByText('Details for Ada')).not.toBeInTheDocument();
    await page.getByRole('cell', { name: 'Ada' }).click();
    await expect.element(page.getByText('Details for Ada')).toBeVisible();
    await page.getByRole('cell', { name: 'Ada' }).click();
    await expect.element(page.getByText('Details for Ada')).not.toBeInTheDocument();
  });

  test('only keeps one row expanded unless allowMultiple is set', async () => {
    await renderDataTable({ rowExpansion: { content } });
    await page.getByRole('cell', { name: 'Ada' }).click();
    await page.getByRole('cell', { name: 'Alan' }).click();
    await expect.element(page.getByText('Details for Alan')).toBeVisible();
    await expect.element(page.getByText('Details for Ada')).not.toBeInTheDocument();
  });

  test('keeps multiple rows expanded when allowMultiple is set', async () => {
    await renderDataTable({ rowExpansion: { content, allowMultiple: true } });
    await page.getByRole('cell', { name: 'Ada' }).click();
    await page.getByRole('cell', { name: 'Alan' }).click();
    await expect.element(page.getByText('Details for Alan')).toBeVisible();
    await expect.element(page.getByText('Details for Ada')).toBeVisible();
  });

  test('collapses a row from its content', async () => {
    await renderDataTable({ rowExpansion: { content } });
    await page.getByRole('cell', { name: 'Grace' }).click();
    await page.getByRole('button', { name: 'Collapse Grace' }).click();
    await expect.element(page.getByText('Details for Grace')).not.toBeInTheDocument();
  });

  test('removes a collapsing row when its transition ends, not after a fixed duration', async () => {
    // initially expanded so that the content is at full height right away
    // (expanding it first would take the whole 5s transition)
    await renderDataTable({
      rowExpansion: {
        content,
        initiallyExpanded: ({ record }) => record.id === 1,
        collapseProps: { transitionDuration: 5000 },
      },
    });
    await expect.element(page.getByText('Details for Ada')).toBeVisible();
    await page.getByRole('button', { name: 'Collapse Ada' }).click();
    // wait until Collapse has started the transition (it first waits for animation frames)
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(document.querySelector('.mantine-datatable-row-expansion-cell')).not.toBeNull();
    // the row should be removed as soon as the height transition reports its end,
    // instead of lingering until a timer set to the full transition duration fires
    document
      .querySelector('.mantine-datatable-row-expansion-cell > div')!
      .dispatchEvent(new TransitionEvent('transitionend', { propertyName: 'height', bubbles: true }));
    await vi.waitFor(
      () => {
        expect(document.querySelector('.mantine-datatable-row-expansion-cell')).toBeNull();
      },
      { timeout: 1000, interval: 20 }
    );
  });

  test('removes a row promptly when the transition duration is 0', async () => {
    await renderDataTable({ rowExpansion: { content, collapseProps: { transitionDuration: 0 } } });
    await page.getByRole('cell', { name: 'Ada' }).click();
    await expect.element(page.getByText('Details for Ada')).toBeVisible();
    await page.getByRole('button', { name: 'Collapse Ada' }).click();
    const startedAt = performance.now();
    await expect.element(page.getByText('Details for Ada')).not.toBeInTheDocument();
    // with no transition running, the expansion rows must not linger for the default duration
    expect(performance.now() - startedAt).toBeLessThan(120);
  });

  test('animates row expansion instead of showing the content at full height instantly', async () => {
    await renderDataTable({ rowExpansion: { content, collapseProps: { transitionDuration: 1000 } } });
    const heights: number[] = [];
    const cell = document.querySelector('tbody td') as HTMLElement;
    const sampling = (async () => {
      const startedAt = performance.now();
      while (performance.now() - startedAt < 700) {
        const collapseEl = document.querySelector('.mantine-datatable-row-expansion-cell > div') as HTMLElement | null;
        if (collapseEl) {
          heights.push(collapseEl.offsetHeight);
        }
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
    })();
    cell.click();
    await sampling;
    // the content must be mounted collapsed and then grow through intermediate
    // heights; if the collapsed mount is skipped it appears at full height at once
    expect(heights).toContain(0);
    expect(heights.some((height) => height > 0 && height < Math.max(...heights))).toBe(true);
  });

  test('keeps a row expanded when it is re-expanded while collapsing', async () => {
    await renderDataTable({ rowExpansion: { content, collapseProps: { transitionDuration: 600 } } });
    await page.getByRole('cell', { name: 'Ada' }).click();
    await expect.element(page.getByText('Details for Ada')).toBeVisible();
    await page.getByRole('cell', { name: 'Ada' }).click();
    // re-expand before the collapse transition has ended
    await new Promise((resolve) => setTimeout(resolve, 150));
    await page.getByRole('cell', { name: 'Ada' }).click();
    // wait past both the would-be collapse fallback timer and the expand transition end:
    // neither must remove the re-expanded row
    await new Promise((resolve) => setTimeout(resolve, 900));
    await expect.element(page.getByText('Details for Ada')).toBeVisible();
  });

  test('expands rows initially', async () => {
    await renderDataTable({ rowExpansion: { content, initiallyExpanded: ({ record }) => record.id === 4 } });
    await expect.element(page.getByText('Details for Linus')).toBeVisible();
  });

  test('always shows the content when trigger is "always"', async () => {
    await renderDataTable({ rowExpansion: { content, trigger: 'always' } });
    for (const { firstName } of people) {
      await expect.element(page.getByText(`Details for ${firstName}`)).toBeVisible();
    }
  });

  test('does not expand rows that are not expandable', async () => {
    await renderDataTable({ rowExpansion: { content, expandable: ({ record }) => record.id !== 1 } });
    await page.getByRole('cell', { name: 'Ada' }).click();
    await page.getByRole('cell', { name: 'Alan' }).click();
    await expect.element(page.getByText('Details for Alan')).toBeVisible();
    await expect.element(page.getByText('Details for Ada')).not.toBeInTheDocument();
  });
});

describe('column toggling & persistence', () => {
  const storeColumnsKey = 'people';
  const toggleableColumns = columns.map((c) => ({ ...c, toggleable: true }));

  test('hides a toggleable column and persists its state in localStorage', async () => {
    await renderDataTable({ columns: toggleableColumns, storeColumnsKey });
    await expect.element(header('Last name')).toBeVisible();
    const lastNameHeader = header('Last name').element().closest('th')!;
    (lastNameHeader.querySelector('[aria-label="Toggle column"] button') as HTMLElement).click();
    await expect.element(header('Last name')).not.toBeInTheDocument();
    expect(headers()).toEqual(['First name', 'Age', 'City']);

    const stored = JSON.parse(localStorage.getItem(`${storeColumnsKey}-columns-toggle`)!);
    expect(stored.find((c: { accessor: string }) => c.accessor === 'lastName').toggled).toBe(false);
  });

  test('restores column visibility from localStorage', async () => {
    localStorage.setItem(
      `${storeColumnsKey}-columns-toggle`,
      JSON.stringify(
        toggleableColumns.map(({ accessor }) => ({
          accessor,
          defaultToggle: true,
          toggleable: true,
          toggled: accessor !== 'age',
        }))
      )
    );
    await renderDataTable({ columns: toggleableColumns, storeColumnsKey });
    await expect.element(header('Age')).not.toBeInTheDocument();
    expect(headers()).toEqual(['First name', 'Last name', 'City']);
  });

  test('restores column order from localStorage', async () => {
    localStorage.setItem(
      `${storeColumnsKey}-columns-order`,
      JSON.stringify(['address.city', 'age', 'lastName', 'firstName'])
    );
    await renderDataTable({ columns: toggleableColumns, storeColumnsKey });
    await expect.poll(headers).toEqual(['City', 'Age', 'Last name', 'First name']);
  });

  test('inserts columns added since the order was persisted at their position in the definitions (#759)', async () => {
    // The order was persisted before the `lastName` column was added, after the user had moved `City` first
    localStorage.setItem(`${storeColumnsKey}-columns-order`, JSON.stringify(['address.city', 'firstName', 'age']));
    await renderDataTable({ columns: toggleableColumns, storeColumnsKey });
    await expect.poll(headers).toEqual(['City', 'First name', 'Last name', 'Age']);
    await expect
      .poll(() => JSON.parse(localStorage.getItem(`${storeColumnsKey}-columns-order`)!))
      .toEqual(['address.city', 'firstName', 'lastName', 'age']);
  });

  test('appends columns added since the order was persisted when they are defined last', async () => {
    localStorage.setItem(`${storeColumnsKey}-columns-order`, JSON.stringify(['age', 'lastName', 'firstName']));
    await renderDataTable({ columns: toggleableColumns, storeColumnsKey });
    await expect.poll(headers).toEqual(['Age', 'Last name', 'First name', 'City']);
  });

  test('renders a column added at runtime in the middle of the definitions at its position (#693)', async () => {
    await render(<DynamicColumnsTable storeColumnsKey={storeColumnsKey} />);
    await expect.poll(headers).toEqual(['First name', 'Age', 'City']);
    await page.getByRole('button', { name: 'Add last name' }).click();
    await expect.poll(headers).toEqual(['First name', 'Last name', 'Age', 'City']);
    expect(cellTexts(1)).toEqual(people.map((p) => p.lastName));
  });

  test('inserts a column added at runtime before a pinned column (#693)', async () => {
    await render(<DynamicPinnedColumnsTable storeColumnsKey={storeColumnsKey} />);
    await expect.poll(headers).toEqual(['First name', 'Age', 'City']);
    await page.getByRole('button', { name: 'Add last name' }).click();
    await expect.poll(headers).toEqual(['First name', 'Age', 'Last name', 'City']);
    await expect
      .poll(() => JSON.parse(localStorage.getItem(`${storeColumnsKey}-columns-order`)!))
      .toEqual(['firstName', 'age', 'lastName', 'address.city']);
  });

  test('lists a column added at runtime in the middle of the definitions at its position in the header menu', async () => {
    await render(<DynamicColumnsTable storeColumnsKey={storeColumnsKey} />);
    await expect.poll(headers).toEqual(['First name', 'Age', 'City']);
    await page.getByRole('button', { name: 'Add last name' }).click();
    await expect.element(header('Last name')).toBeVisible();
    await page.getByRole('rowgroup').first().click({ button: 'right' });
    await expect.element(page.getByRole('checkbox', { name: 'Last name' })).toBeChecked();
    const checkboxLabels = page
      .getByRole('checkbox')
      .elements()
      .map((checkbox) => (checkbox as HTMLInputElement).labels?.[0]?.textContent);
    expect(checkboxLabels).toEqual(['First name', 'Last name', 'Age', 'City']);
  });

  test('falls back to the default column state when localStorage holds malformed data (#818)', async () => {
    localStorage.setItem(`${storeColumnsKey}-columns-toggle`, JSON.stringify({ not: 'an array' }));
    localStorage.setItem(`${storeColumnsKey}-columns-order`, JSON.stringify('nope'));
    await renderDataTable({ columns: toggleableColumns, storeColumnsKey });
    await expect.element(header('First name')).toBeVisible();
    expect(headers()).toEqual(['First name', 'Last name', 'Age', 'City']);
  });

  test('ignores localStorage values under an empty key when storeColumnsKey is not set (#845)', async () => {
    localStorage.setItem('', JSON.stringify([]));
    await renderDataTable();
    await expect.element(header('First name')).toBeVisible();
    expect(headers()).toEqual(['First name', 'Last name', 'Age', 'City']);
    expect(cellTexts(0)).toEqual(people.map((p) => p.firstName));
  });
});

describe('column groups', () => {
  // Header rows as `title|colSpan|rowSpan|pinned side` strings
  const headerRows = () =>
    Array.from(document.querySelectorAll('thead tr'), (tr) =>
      Array.from(
        tr.querySelectorAll('th'),
        (th) => `${th.textContent}|${th.colSpan}|${th.rowSpan}|${th.getAttribute('data-pinned') ?? ''}`
      )
    );

  const groups = [
    { id: 'name', columns: [{ accessor: 'firstName' }, { accessor: 'lastName' }] },
    { id: 'details', columns: [{ accessor: 'age' }, { accessor: 'address.city', title: 'City' }] },
  ] as const;

  test('renders group headers spanning their columns', async () => {
    await renderDataTable({ columns: undefined, groups: groups.map((g) => ({ ...g, columns: [...g.columns] })) });
    await expect.element(page.getByRole('table')).toBeVisible();
    expect(headerRows()).toEqual([
      ['Name|2|1|', 'Details|2|1|'],
      ['First name|1|1|', 'Last name|1|1|', 'Age|1|1|', 'City|1|1|'],
    ]);
  });

  test('splits a group header when one of its columns is pinned to the other side', async () => {
    await renderDataTable({
      columns: undefined,
      groups: [
        { id: 'name', columns: [{ accessor: 'firstName' }, { accessor: 'lastName', pinned: 'right' }] },
        { id: 'details', columns: [...groups[1].columns] },
      ],
    });
    await expect.element(page.getByRole('table')).toBeVisible();
    await expect.poll(headerRows).toEqual([
      ['Name|1|1|', 'Details|2|1|', 'Name|1|1|right'],
      ['First name|1|1|', 'Age|1|1|', 'City|1|1|', 'Last name|1|1|right'],
    ]);
  });

  test('keeps group headers in sync with toggled columns', async () => {
    localStorage.setItem(
      'grouped-columns-toggle',
      JSON.stringify(
        ['firstName', 'lastName', 'age', 'address.city'].map((accessor) => ({
          accessor,
          defaultToggle: true,
          toggleable: true,
          toggled: accessor !== 'age',
        }))
      )
    );
    await renderDataTable({
      columns: undefined,
      groups: groups.map((g) => ({ ...g, columns: g.columns.map((c) => ({ ...c, toggleable: true })) })),
      storeColumnsKey: 'grouped',
    });
    await expect.element(page.getByRole('table')).toBeVisible();
    await expect.poll(headerRows).toEqual([
      ['Name|2|1|', 'Details|1|1|'],
      ['First name|1|1|', 'Last name|1|1|', 'City|1|1|'],
    ]);
  });

  test('pins parent group headers in multilevel groups when all of their columns are pinned', async () => {
    await renderDataTable({
      columns: undefined,
      groups: [
        {
          id: 'person',
          groups: [
            {
              id: 'name',
              columns: [
                { accessor: 'firstName', pinned: 'left' },
                { accessor: 'lastName', pinned: 'left' },
              ],
            },
          ],
        },
        { id: 'details', columns: [...groups[1].columns] },
      ],
    });
    await expect.element(page.getByRole('table')).toBeVisible();
    await expect
      .poll(headerRows)
      .toEqual([
        ['Person|2|1|left', 'Details|2|2|'],
        ['Name|2|1|left'],
        ['First name|1|1|left', 'Last name|1|1|left', 'Age|1|1|', 'City|1|1|'],
      ]);
  });
});

describe('default column props', () => {
  test('applies defaultToggle from defaultColumnProps, with column props taking precedence', async () => {
    await renderDataTable({
      columns: [{ accessor: 'firstName', defaultToggle: true }, ...columns.slice(1)],
      defaultColumnProps: { toggleable: true, defaultToggle: false },
      storeColumnsKey: 'default-toggle',
    });
    await expect.element(page.getByRole('table')).toBeVisible();
    await expect.poll(headers).toEqual(['First name']);
  });

  test('makes columns toggleable from the header context menu via defaultColumnProps', async () => {
    await renderDataTable({ defaultColumnProps: { toggleable: true }, storeColumnsKey: 'default-toggleable' });
    await page.getByRole('rowgroup').first().click({ button: 'right' });
    await expect.element(page.getByRole('checkbox', { name: 'First name' })).toBeChecked();
    expect(page.getByRole('checkbox').all()).toHaveLength(columns.length);
    await page.getByRole('checkbox', { name: 'Age' }).click();
    await expect.poll(headers).toEqual(['First name', 'Last name', 'City']);
  });

  test('persists the actual defaultToggle value of each column', async () => {
    await renderDataTable({
      columns: [{ accessor: 'firstName', toggleable: true, defaultToggle: false }, ...columns.slice(1)],
      storeColumnsKey: 'stored-default-toggle',
    });
    await expect.element(page.getByRole('table')).toBeVisible();
    await expect
      .poll(() => JSON.parse(localStorage.getItem('stored-default-toggle-columns-toggle') ?? '[]')[0])
      .toEqual(expect.objectContaining({ accessor: 'firstName', defaultToggle: false, toggled: false }));
  });
});

describe('colors', () => {
  const rowBackground = (index: number) => getComputedStyle(bodyRows()[index].element()).backgroundColor;
  const RED = 'rgb(255, 0, 0)';

  test('stripes odd rows by default and even rows when striped is "even"', async () => {
    const { rerender } = await renderDataTable({ striped: true, stripedColor: '#ff0000' });
    await expect.element(page.getByRole('table')).toBeVisible();
    expect([rowBackground(0) === RED, rowBackground(1) === RED]).toEqual([true, false]);
    await rerender(
      <MantineProvider>
        <DataTable records={people} columns={columns} striped="even" stripedColor="#ff0000" />
      </MantineProvider>
    );
    await expect.poll(() => [rowBackground(0) === RED, rowBackground(1) === RED]).toEqual([false, true]);
  });

  test.each([true, 'even'] as const)(
    'highlights striped and non-striped rows on hover (striped=%s)',
    async (striped) => {
      await renderDataTable({
        striped,
        stripedColor: '#ff0000',
        highlightOnHover: true,
        highlightOnHoverColor: '#0000ff',
      });
      for (const index of [0, 1]) {
        await userEvent.hover(bodyRows()[index]);
        await expect.poll(() => rowBackground(index)).toBe('rgb(0, 0, 255)');
      }
    }
  );

  test('applies selectionColor to selected rows', async () => {
    await renderDataTable({
      selectedRecords: [people[1]],
      onSelectedRecordsChange: () => undefined,
      selectionColor: '#00ff00',
    });
    await expect.element(page.getByRole('table')).toBeVisible();
    const selectedCell = bodyRows()[1].element().querySelector('td:not(.mantine-datatable-row-selector-cell)')!;
    expect(getComputedStyle(selectedCell).backgroundColor).toBe('rgb(0, 255, 0)');
  });
});

describe('type exports', () => {
  test('exports the prop types used by DataTableProps', () => {
    const colorProps: DataTableColorProps<Person> = { selectionColor: 'red' };
    const columnProps: Partial<DataTableColumnProps<Person>> = {};
    const loaderProps: DataTableLoaderProps = { loaderSize: 'md' };
    const pageSizeSelectorProps: Partial<DataTablePageSizeSelectorProps> = {};
    const scrollProps: DataTableScrollProps = {};
    expect([colorProps, columnProps, loaderProps, pageSizeSelectorProps, scrollProps]).toHaveLength(5);
  });
});

describe('scrolling', () => {
  const manyPeople = Array.from({ length: 40 }, (_, i) => ({ ...people[i % people.length], id: i + 1 }));
  const viewport = () => document.querySelector<HTMLElement>('.mantine-datatable-scroll-area-viewport')!;

  test('becomes scrollable when height is set', async () => {
    await renderDataTable({ records: manyPeople, height: 300 });
    await expect.element(page.getByRole('table')).toBeVisible();
    expect(viewport().clientHeight).toBe(300);
    expect(viewport().scrollHeight).toBeGreaterThan(300);
  });

  test('becomes scrollable when only maxHeight is set', async () => {
    await renderDataTable({ records: manyPeople, maxHeight: 300 });
    await expect.element(page.getByRole('table')).toBeVisible();
    expect(document.querySelector<HTMLElement>('.mantine-datatable')!.offsetHeight).toBe(300);
    expect(viewport().clientHeight).toBe(300);
    viewport().scrollTop = viewport().scrollHeight;
    await expect.poll(() => viewport().scrollTop).toBeGreaterThan(0);
  });

  test('grows with its content when no height is set', async () => {
    await renderDataTable({ records: manyPeople });
    await expect.element(page.getByRole('table')).toBeVisible();
    expect(viewport().clientHeight).toBe(viewport().scrollHeight);
  });
});

describe('styling', () => {
  test('resolves function and array values of styles.table (#835)', async () => {
    await renderDataTable({
      styles: {
        table: [(theme) => ({ outlineColor: theme.colors.red[6] }), { outlineStyle: 'dashed' }],
      },
    });
    await expect.element(page.getByRole('table')).toBeVisible();
    const style = getComputedStyle(page.getByRole('table').element());
    expect(style.outlineStyle).toBe('dashed');
    expect(style.outlineColor).toBe('rgb(250, 82, 82)');
  });

  test('applies rowClassName and rowStyle per record', async () => {
    await renderDataTable({
      rowClassName: ({ age }) => (age > 80 ? 'senior' : undefined),
      rowStyle: ({ id }) => (id === 1 ? { fontStyle: 'italic' } : undefined),
    });
    await expect.element(page.getByRole('cell', { name: 'Ada' })).toBeVisible();
    expect(bodyRows().map((r) => r.element().classList.contains('senior'))).toEqual([false, false, true, false, true]);
    expect(getComputedStyle(bodyRows()[0].element()).fontStyle).toBe('italic');
  });
});

describe('theme default props', () => {
  function renderWithTheme(theme: MantineThemeOverride, props: Partial<DataTableProps<Person>> = {}) {
    const tableProps = { records: people, columns, ...props } as DataTableProps<Person>;
    return render(
      <MantineProvider theme={theme}>
        <DataTable {...tableProps} />
      </MantineProvider>
    );
  }

  const themeWithDefaultProps = createTheme({
    components: {
      DataTable: {
        defaultProps: {
          withTableBorder: true,
          withColumnBorders: true,
          noRecordsText: 'Nothing here',
          verticalAlign: 'top',
        },
      },
    },
  });

  const root = () => page.getByRole('table').element().closest('.mantine-datatable')!;

  test('applies default props set in the Mantine theme', async () => {
    await renderWithTheme(themeWithDefaultProps, { records: [] });
    await expect.element(page.getByText('Nothing here')).toBeVisible();
    expect(root()).toHaveClass('mantine-datatable-with-border');
    expect(page.getByRole('table').element()).toHaveClass('mantine-datatable-vertical-align-top');
    // props DataTable doesn't handle itself are passed down to the Mantine Table
    expect(document.querySelector('thead th')).toHaveAttribute('data-with-column-border');
  });

  test('lets the props passed to the component take precedence over the theme default props', async () => {
    await renderWithTheme(themeWithDefaultProps, {
      records: [],
      withTableBorder: false,
      withColumnBorders: false,
      noRecordsText: 'No people',
    });
    await expect.element(page.getByText('No people')).toBeVisible();
    expect(page.getByText('Nothing here').query()).toBeNull();
    expect(root()).not.toHaveClass('mantine-datatable-with-border');
    expect(document.querySelector('thead th')).not.toHaveAttribute('data-with-column-border');
  });

  test('falls back to the theme default props for props set to undefined', async () => {
    await renderWithTheme(themeWithDefaultProps, { records: [], noRecordsText: undefined, verticalAlign: undefined });
    await expect.element(page.getByText('Nothing here')).toBeVisible();
    expect(page.getByRole('table').element()).toHaveClass('mantine-datatable-vertical-align-top');
  });

  test('resolves theme default props defined as a function of the theme', async () => {
    await renderWithTheme(
      createTheme({
        primaryColor: 'grape',
        components: {
          DataTable: {
            defaultProps: (theme: MantineTheme) => ({ noRecordsText: `No records (${theme.primaryColor})` }),
          },
        },
      }),
      { records: [] }
    );
    await expect.element(page.getByText('No records (grape)')).toBeVisible();
  });
});

describe('column filters', () => {
  test('gives the filter button an accessible name derived from the column title', async () => {
    await renderDataTable({
      columns: [
        { accessor: 'firstName', filter: <div>First name filter</div> },
        { accessor: 'address.city', title: 'City', filter: <div>City filter</div> },
      ],
    });
    await expect.element(page.getByRole('button', { name: 'Filter First name' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Filter City' })).toBeVisible();
  });

  test('uses a custom filter button label when provided', async () => {
    await renderDataTable({
      columns: [{ accessor: 'firstName', filter: <div>Filter content</div>, filterButtonLabel: 'Filtrer le prénom' }],
    });
    await expect.element(page.getByRole('button', { name: 'Filtrer le prénom' })).toBeVisible();
    await page.getByRole('button', { name: 'Filtrer le prénom' }).click();
    await expect.element(page.getByText('Filter content')).toBeVisible();
  });

  test('uses custom filter icons depending on whether a filter is in effect', async () => {
    await renderDataTable({
      columns: [
        { accessor: 'firstName', filter: <div>First name filter</div> },
        { accessor: 'age', filter: <div>Age filter</div>, filtering: true },
      ],
      filterIcons: {
        unfiltered: <span data-testid="unfiltered-icon" />,
        filtered: <span data-testid="filtered-icon" />,
      },
    });
    const firstNameButton = page.getByRole('button', { name: 'Filter First name' });
    const ageButton = page.getByRole('button', { name: 'Filter Age' });
    await expect.element(firstNameButton.getByTestId('unfiltered-icon')).toBeInTheDocument();
    await expect.element(ageButton.getByTestId('filtered-icon')).toBeInTheDocument();
    expect(firstNameButton.element().querySelector('svg')).toBeNull();
    expect(ageButton.element().querySelector('svg')).toBeNull();
  });

  test('falls back to the default filter icons for omitted keys', async () => {
    await renderDataTable({
      columns: [
        { accessor: 'firstName', filter: <div>First name filter</div> },
        { accessor: 'age', filter: <div>Age filter</div>, filtering: true },
      ],
      filterIcons: { filtered: <span data-testid="filtered-icon" /> },
    });
    const firstNameButton = page.getByRole('button', { name: 'Filter First name' });
    const ageButton = page.getByRole('button', { name: 'Filter Age' });
    await expect.element(ageButton.getByTestId('filtered-icon')).toBeInTheDocument();
    expect(firstNameButton.element().querySelector('svg')).not.toBeNull();
    expect(ageButton.element().querySelector('svg')).toBeNull();
  });
});

describe('column resizing', () => {
  const resizableColumns = columns.map((c) => ({ ...c, resizable: true }));
  const headerCell = (accessor: string) =>
    document.querySelector<HTMLElement>(`thead th[data-accessor="${accessor}"]`)!;
  const resizeHandle = (accessor: string) =>
    headerCell(accessor).querySelector<HTMLElement>('.mantine-datatable-header-resizable-handle');
  const headerWidth = (accessor: string) => Math.round(headerCell(accessor).getBoundingClientRect().width);
  const viewport = () => document.querySelector<HTMLElement>('.mantine-datatable-scroll-area-viewport')!;
  // cell widths are rounded when the pixel lock is taken, so allow a 1px rounding difference
  const expectNoHorizontalOverflow = () => {
    const element = viewport();
    expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth + 1);
  };

  function dragResizeHandle(accessor: string, deltaX: number) {
    const handle = resizeHandle(accessor)!;
    const { left, width } = handle.getBoundingClientRect();
    const startX = left + width / 2;
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: startX }));
    document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: startX + deltaX }));
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: startX + deltaX }));
  }

  function renderRtlDataTable(props: Partial<DataTableProps<Person>> = {}) {
    const tableProps = { records: people, columns, ...props } as DataTableProps<Person>;
    return render(
      <MantineProvider>
        <DirectionProvider initialDirection="rtl" detectDirection={false}>
          <Box dir="rtl">
            <DataTable {...tableProps} />
          </Box>
        </DirectionProvider>
      </MantineProvider>
    );
  }

  test('takes the width from the next column by default and has no handle on the last column', async () => {
    await renderDataTable({ columns: resizableColumns });
    await expect.element(header('First name')).toBeVisible();
    expect(resizeHandle('address.city')).toBeNull();

    const [firstName, lastName, age] = [headerWidth('firstName'), headerWidth('lastName'), headerWidth('age')];
    dragResizeHandle('firstName', 100);
    await expect.poll(() => headerWidth('firstName')).toBe(firstName + 100);
    expect(headerWidth('lastName')).toBe(lastName - 100);
    expect(headerWidth('age')).toBe(age);
    expectNoHorizontalOverflow();
  });

  test('only resizes the dragged column when independentColumnResizing is set', async () => {
    await renderDataTable({ columns: resizableColumns, independentColumnResizing: true });
    await expect.element(header('First name')).toBeVisible();

    const [firstName, lastName, age] = [headerWidth('firstName'), headerWidth('lastName'), headerWidth('age')];
    const tableWidth = page.getByRole('table').element().getBoundingClientRect().width;
    dragResizeHandle('firstName', 100);
    await expect.poll(() => headerWidth('firstName')).toBe(firstName + 100);
    expect(headerWidth('lastName')).toBe(lastName);
    expect(headerWidth('age')).toBe(age);
    // the table grows into horizontal overflow instead of shrinking the neighbor
    expect(page.getByRole('table').element().getBoundingClientRect().width).toBeGreaterThan(tableWidth);
    expect(viewport().scrollWidth).toBeGreaterThan(viewport().clientWidth);

    dragResizeHandle('lastName', -100);
    await expect.poll(() => headerWidth('lastName')).toBe(lastName - 100);
    expect(headerWidth('firstName')).toBe(firstName + 100);
    expect(headerWidth('age')).toBe(age);
  });

  test('shrinks the scroll area with the table when independentColumnResizing is set', async () => {
    await renderDataTable({ columns: resizableColumns, independentColumnResizing: true });
    await expect.element(header('First name')).toBeVisible();

    const root = document.querySelector<HTMLElement>('.mantine-datatable')!;
    const scrollArea = document.querySelector<HTMLElement>('.mantine-datatable-scroll-area')!;
    const table = page.getByRole('table').element();
    const initialWidth = root.getBoundingClientRect().width;

    dragResizeHandle('lastName', -100);

    await expect.poll(() => Math.round(table.getBoundingClientRect().width)).toBeLessThan(Math.round(initialWidth));
    expect(Math.abs(root.getBoundingClientRect().width - table.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
    expect(
      Math.abs(scrollArea.getBoundingClientRect().width - table.getBoundingClientRect().width)
    ).toBeLessThanOrEqual(1);
    expectNoHorizontalOverflow();
  });

  test('shows the horizontal scrollbar when independentColumnResizing grows the table', async () => {
    await renderDataTable({ columns: resizableColumns, independentColumnResizing: true });
    await expect.element(header('First name')).toBeVisible();

    const content = () => viewport().firstElementChild as HTMLElement;
    const horizontalScrollbar = () =>
      document.querySelector<HTMLElement>(
        '.mantine-datatable-scroll-area [data-mantine-scrollbar][data-orientation="horizontal"]'
      );

    expect(horizontalScrollbar()).toBeNull();

    dragResizeHandle('firstName', 100);

    await expect
      .poll(() => Math.round(content().getBoundingClientRect().width))
      .toBeGreaterThan(viewport().clientWidth);
    await expect.poll(() => !!horizontalScrollbar()).toBe(true);
    document.querySelector('.mantine-datatable-scroll-area')!.dispatchEvent(new PointerEvent('pointerenter'));
    await expect.poll(() => horizontalScrollbar()?.getAttribute('data-state')).toBe('visible');
    expect(viewport().scrollWidth).toBeGreaterThan(viewport().clientWidth);
  });

  test.each([false, true])(
    'makes the last column resizable when independentColumnResizing is set (pinLastColumn: %s)',
    async (pinLastColumn) => {
      await renderDataTable({ columns: resizableColumns, independentColumnResizing: true, pinLastColumn });
      await expect.element(header('City')).toBeVisible();
      // the last column handle must not overflow the table
      expectNoHorizontalOverflow();

      const [age, city] = [headerWidth('age'), headerWidth('address.city')];
      dragResizeHandle('address.city', -100);
      await expect.poll(() => headerWidth('address.city')).toBe(city - 100);
      expect(headerWidth('age')).toBe(age);
    }
  );

  test('has no handle on the last visible column when the columns after it are hidden', async () => {
    await renderDataTable({
      columns: [...resizableColumns, { accessor: 'id', resizable: true, hidden: true }],
    });
    await expect.element(header('First name')).toBeVisible();
    expect(resizeHandle('address.city')).toBeNull();
  });

  test('only resizes the dragged column in RTL when independentColumnResizing is set', async () => {
    await renderRtlDataTable({ columns: resizableColumns, independentColumnResizing: true });
    await expect.element(header('First name')).toBeVisible();

    const [firstName, lastName] = [headerWidth('firstName'), headerWidth('lastName')];
    // in RTL the leading edge of a column is on its left, so dragging left widens it
    dragResizeHandle('firstName', -100);
    await expect.poll(() => headerWidth('firstName')).toBe(firstName + 100);
    expect(headerWidth('lastName')).toBe(lastName);
  });

  test('does not shrink a column below the minimum width when independentColumnResizing is set', async () => {
    await renderDataTable({ columns: resizableColumns, independentColumnResizing: true });
    await expect.element(header('First name')).toBeVisible();

    dragResizeHandle('firstName', -10000);
    await expect.poll(() => headerWidth('firstName')).toBe(50);
  });

  test('only resets the double-clicked column when independentColumnResizing is set', async () => {
    await renderDataTable({ columns: resizableColumns, independentColumnResizing: true });
    await expect.element(header('First name')).toBeVisible();

    dragResizeHandle('lastName', -100);
    await expect.poll(() => headerCell('lastName').style.width).not.toBe('');
    const lastNameWidth = headerCell('lastName').style.width;
    resizeHandle('firstName')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await expect.poll(() => headerCell('firstName').style.width).toBe('');
    expect(headerCell('lastName').style.width).toBe(lastNameWidth);
  });
});

describe('column maxWidth', () => {
  const longText = 'A very long piece of text that goes on and on and on and on';
  const recordsWith = (firstName: string, lastName: string): Person[] => [
    { id: 1, firstName, lastName, age: 36, address: { city: 'London' } },
  ];
  const headerCell = (accessor: string) =>
    document.querySelector<HTMLElement>(`thead th[data-accessor="${accessor}"]`)!;
  const bodyCell = (columnIndex: number) => document.querySelectorAll<HTMLElement>('tbody td')[columnIndex]!;
  const footerCell = (columnIndex: number) => document.querySelectorAll<HTMLElement>('tfoot th')[columnIndex]!;
  const widthOf = (element: HTMLElement) => Math.round(element.getBoundingClientRect().width);

  test('caps a column at maxWidth and truncates long ellipsis content', async () => {
    await renderDataTable({
      records: recordsWith(longText, longText),
      columns: [
        { accessor: 'firstName', ellipsis: true, maxWidth: 100 },
        { accessor: 'lastName', ellipsis: true },
      ],
    });
    await expect.element(header('First name')).toBeVisible();

    const cappedHeader = headerCell('firstName');
    const cappedBody = bodyCell(0);
    // single-line (`ellipsis`) columns are capped via `width: 0` + `max-width`,
    // so the width itself is not fixed above zero and nothing forces a minimum
    expect(cappedHeader.style.width).toBe('0px');
    expect(cappedHeader.style.minWidth).toBe('');
    expect(cappedHeader.style.maxWidth).toBe('100px');
    expect(cappedBody.style.width).toBe('0px');
    expect(cappedBody.style.minWidth).toBe('');
    expect(cappedBody.style.maxWidth).toBe('100px');

    await expect.poll(() => widthOf(cappedHeader)).toBeLessThanOrEqual(120);
    await expect.poll(() => widthOf(cappedBody)).toBeLessThanOrEqual(120);
    expect(widthOf(cappedBody)).toBeGreaterThan(50);
    // the long content is truncated instead of stretching the column
    expect(cappedBody.scrollWidth).toBeGreaterThan(cappedBody.clientWidth);
    // while the uncapped column is free to grow much wider than the cap
    expect(widthOf(bodyCell(1))).toBeGreaterThan(widthOf(cappedBody) * 2);
  });

  test('shrinks below maxWidth when the content is short', async () => {
    await renderDataTable({
      records: recordsWith('Ada', longText),
      columns: [{ accessor: 'firstName', ellipsis: true, maxWidth: 300 }, { accessor: 'lastName' }],
    });
    await expect.element(header('First name')).toBeVisible();

    expect(headerCell('firstName').style.width).toBe('0px');
    await expect.poll(() => widthOf(headerCell('firstName'))).toBeLessThan(300);
    await expect.poll(() => widthOf(bodyCell(0))).toBeLessThan(300);
    expect(widthOf(bodyCell(0))).toBeLessThan(widthOf(bodyCell(1)));
  });

  // The trailing automatic-width `age` column absorbs the leftover table width;
  // when every column has a specified width, browsers distribute the leftover
  // space across all of them regardless of `min-width`/`max-width` (pre-existing
  // behavior that also applies to plain `width` columns).
  test('caps a fixed width when width is larger than maxWidth', async () => {
    await renderDataTable({
      records: recordsWith(longText, longText),
      columns: [
        { accessor: 'firstName', width: 250, maxWidth: 100 },
        { accessor: 'lastName', width: 100 },
        { accessor: 'age' },
      ],
    });
    await expect.element(header('First name')).toBeVisible();

    expect(headerCell('firstName').style.width).toBe('100px');
    expect(headerCell('firstName').style.maxWidth).toBe('100px');
    expect(bodyCell(0).style.width).toBe('100px');
    await expect.poll(() => widthOf(headerCell('firstName'))).toBeLessThanOrEqual(120);
    await expect
      .poll(() => Math.abs(widthOf(headerCell('firstName')) - widthOf(headerCell('lastName'))))
      .toBeLessThanOrEqual(1);
    expect(Math.abs(widthOf(bodyCell(0)) - widthOf(bodyCell(1)))).toBeLessThanOrEqual(1);
  });

  test('keeps the width when width is smaller than maxWidth', async () => {
    await renderDataTable({
      records: recordsWith('Ada', 'Alan'),
      columns: [
        { accessor: 'firstName', width: 100, maxWidth: 250 },
        { accessor: 'lastName', width: 100 },
        { accessor: 'age' },
      ],
    });
    await expect.element(header('First name')).toBeVisible();

    expect(headerCell('firstName').style.width).toBe('100px');
    await expect.poll(() => widthOf(headerCell('firstName'))).toBeLessThanOrEqual(120);
    await expect
      .poll(() => Math.abs(widthOf(headerCell('firstName')) - widthOf(headerCell('lastName'))))
      .toBeLessThanOrEqual(1);
    expect(Math.abs(widthOf(bodyCell(0)) - widthOf(bodyCell(1)))).toBeLessThanOrEqual(1);
  });

  test('caps the width across different units', async () => {
    await renderDataTable({
      records: recordsWith(longText, longText),
      columns: [
        { accessor: 'firstName', width: '20rem', maxWidth: 100 },
        { accessor: 'lastName', width: 100 },
        { accessor: 'age' },
      ],
    });
    await expect.element(header('First name')).toBeVisible();

    await expect.poll(() => widthOf(headerCell('firstName'))).toBeLessThanOrEqual(120);
    await expect
      .poll(() => Math.abs(widthOf(headerCell('firstName')) - widthOf(headerCell('lastName'))))
      .toBeLessThanOrEqual(1);
  });

  test('applies maxWidth to footer cells', async () => {
    await renderDataTable({
      records: recordsWith(longText, longText),
      columns: [
        { accessor: 'firstName', ellipsis: true, maxWidth: 100, footer: 'First footer' },
        { accessor: 'lastName', footer: 'Last footer' },
      ],
    });
    await expect.element(header('First name')).toBeVisible();

    const footer = footerCell(0);
    expect(footer.style.width).toBe('0px');
    expect(footer.style.minWidth).toBe('');
    expect(footer.style.maxWidth).toBe('100px');
    await expect.poll(() => widthOf(footer)).toBeLessThanOrEqual(120);
  });

  test('honors maxWidth set via defaultColumnProps', async () => {
    await renderDataTable({
      records: recordsWith(longText, longText),
      columns: [
        { accessor: 'firstName', ellipsis: true },
        // explicit `undefined` opts this column out of the default `maxWidth`,
        // leaving an automatic-width column to absorb the leftover table width
        { accessor: 'lastName', ellipsis: true, maxWidth: undefined },
      ],
      defaultColumnProps: { maxWidth: 120 },
    });
    await expect.element(header('First name')).toBeVisible();

    expect(headerCell('firstName').style.maxWidth).toBe('120px');
    expect(bodyCell(0).style.maxWidth).toBe('120px');
    await expect.poll(() => widthOf(bodyCell(0))).toBeLessThanOrEqual(140);
  });

  test('applies a plain max-width to wrapping columns', async () => {
    await renderDataTable({
      records: recordsWith(longText, longText),
      columns: [{ accessor: 'firstName', maxWidth: 100 }, { accessor: 'lastName' }],
    });
    await expect.element(header('First name')).toBeVisible();

    // wrapping content uses plain `max-width` (no `width: 0` trick, which would
    // collapse the column to its longest word)
    expect(headerCell('firstName').style.width).toBe('');
    expect(headerCell('firstName').style.maxWidth).toBe('100px');
    expect(bodyCell(0).style.width).toBe('');
    expect(bodyCell(0).style.maxWidth).toBe('100px');
  });

  test('caps a resizable column header at maxWidth, including while dragging', async () => {
    await renderDataTable({
      records: recordsWith(longText, longText),
      columns: [
        { accessor: 'firstName', ellipsis: true, maxWidth: 100, resizable: true },
        { accessor: 'lastName', ellipsis: true },
      ],
      independentColumnResizing: true,
    });
    await expect.element(header('First name')).toBeVisible();

    const cappedHeader = headerCell('firstName');
    expect(cappedHeader.style.maxWidth).toBe('100px');
    expect(cappedHeader.style.minWidth).toBe('');
    await expect.poll(() => widthOf(cappedHeader)).toBeLessThanOrEqual(120);
    const initialWidth = widthOf(cappedHeader);

    const handle = cappedHeader.querySelector<HTMLElement>('.mantine-datatable-header-resizable-handle')!;
    const { left, width } = handle.getBoundingClientRect();
    const startX = left + width / 2;
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: startX }));
    document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: startX + 200 }));
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: startX + 200 }));

    await expect.poll(() => widthOf(cappedHeader) <= initialWidth + 1).toBe(true);
  });
});
