import { ActionIcon, Box, Center, Flex, Group, type MantineStyleProp, type MantineTheme, TableTh } from '@mantine/core';
import clsx from 'clsx';
import { type JSX, useRef, useState } from 'react';
import { useDataTableColumnsContext } from './DataTableColumns.context';
import { DataTableHeaderCellFilter } from './DataTableHeaderCellFilter';
import { DataTablePinnableDropdown } from './DataTablePinnableDropdown';
import { DataTableResizableHeaderHandle } from './DataTableResizableHeaderHandle';
import type { PinnedColumnInfo } from './hooks';
import { useMediaQueryStringOrFunction } from './hooks';
import { IconArrowsVertical } from './icons/IconArrowsVertical';
import { IconArrowUp } from './icons/IconArrowUp';
import { IconGripVertical } from './icons/IconGripVertical';
import { IconX } from './icons/IconX';
import type { DataTableColumn, DataTableFilterIcons, DataTableSortProps } from './types';
import { ELLIPSIS, NOWRAP, TEXT_ALIGN_CENTER, TEXT_ALIGN_LEFT, TEXT_ALIGN_RIGHT } from './utilityClasses';
import { getColumnWidthStyle, humanize } from './utils';

type DataTableHeaderCellProps<T> = {
  className: string | undefined;
  style: MantineStyleProp | undefined;
  pinnedInfo: PinnedColumnInfo | undefined;
  visibleMediaQuery: string | ((theme: MantineTheme) => string) | undefined;
  title: React.ReactNode | undefined;
  sortStatus: DataTableSortProps<T>['sortStatus'];
  sortIcons: DataTableSortProps<T>['sortIcons'];
  sortLabels: DataTableSortProps<T>['sortLabels'];
  onSortStatusChange: DataTableSortProps<T>['onSortStatusChange'];
  allowUnsort: DataTableSortProps<T>['allowUnsort'];
  filterIcons: DataTableFilterIcons | undefined;
  lastColumn: boolean;
  independentColumnResizing: boolean | undefined;
} & Pick<
  DataTableColumn<T>,
  | 'accessor'
  | 'sortable'
  | 'draggable'
  | 'toggleable'
  | 'pinnable'
  | 'resizable'
  | 'textAlign'
  | 'width'
  | 'maxWidth'
  | 'ellipsis'
  | 'noWrap'
  | 'filter'
  | 'filterPopoverProps'
  | 'filterPopoverDisableClickOutside'
  | 'filterButtonLabel'
  | 'filtering'
  | 'sortKey'
>;

export function DataTableHeaderCell<T>({
  className,
  style,
  pinnedInfo,
  accessor,
  visibleMediaQuery,
  title,
  sortable,
  draggable,
  toggleable,
  pinnable,
  resizable,
  lastColumn,
  independentColumnResizing,
  sortIcons,
  sortLabels,
  textAlign,
  width,
  maxWidth,
  ellipsis,
  noWrap,
  sortStatus,
  onSortStatusChange,
  allowUnsort,
  filter,
  filterPopoverProps,
  filterPopoverDisableClickOutside,
  filterButtonLabel,
  filterIcons,
  filtering,
  sortKey,
}: DataTableHeaderCellProps<T>): JSX.Element | null {
  const {
    setSourceColumn,
    setTargetColumn,
    swapColumns,
    columnsToggle,
    setColumnsToggle,
    columnsPinning,
    setColumnsPinning,
  } = useDataTableColumnsContext();
  const [dragOver, setDragOver] = useState<boolean>(false);
  const columnRef = useRef<HTMLTableCellElement | null>(null);

  // Get current pinning state for this column
  const pinningState = columnsPinning?.find((p) => p.accessor === accessor);
  const currentPinned = pinningState?.pinned;

  if (!useMediaQueryStringOrFunction(visibleMediaQuery)) return null;
  const text = title ?? humanize(accessor as string);
  const tooltip = typeof text === 'string' ? text : undefined;

  const sortAction =
    sortable && onSortStatusChange
      ? (e?: React.BaseSyntheticEvent) => {
          if (e?.defaultPrevented) return;
          const isSortedByThisColumn = sortStatus?.columnAccessor === accessor;
          const isSortedDesc = isSortedByThisColumn && sortStatus?.direction === 'desc';
          if (allowUnsort && isSortedDesc) {
            onSortStatusChange({ columnAccessor: '', sortKey: undefined, direction: 'asc' });
            return;
          }
          onSortStatusChange({
            sortKey,
            columnAccessor: accessor,
            direction: isSortedByThisColumn
              ? sortStatus.direction === 'asc'
                ? 'desc'
                : 'asc'
              : (sortStatus?.direction ?? 'asc'),
          });
        }
      : undefined;

  const handleColumnDragStart = (e: React.DragEvent) => {
    e.stopPropagation();
    setSourceColumn(accessor as string);
    setDragOver(false);
  };

  const handleColumnDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setTargetColumn(accessor as string);
    setDragOver(true);
  };

  const handleColumnDrop = () => {
    setTargetColumn(accessor as string);
    setDragOver(false);
    swapColumns();
  };

  const handleColumnDragEnter = () => {
    setDragOver(true);
  };

  const handleColumnDragLeave = () => {
    setDragOver(false);
  };

  const handleColumnToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    setColumnsToggle(
      columnsToggle.map((c) => {
        if (c.accessor === accessor) {
          return { ...c, toggled: false };
        }
        return c;
      })
    );
  };

  const handlePinChange = (pinned: 'left' | 'right' | undefined) => {
    setColumnsPinning((prev) =>
      prev.map((p) => {
        if (p.accessor === accessor) {
          return { ...p, pinned };
        }
        return p;
      })
    );
  };

  return (
    <TableTh
      data-accessor={accessor}
      data-pinned={pinnedInfo?.position}
      data-pinned-shadow={pinnedInfo?.isBoundary ? pinnedInfo.position : undefined}
      className={clsx(
        {
          'mantine-datatable-header-cell-sortable': sortable,
          'mantine-datatable-header-cell-toggleable': toggleable,
          'mantine-datatable-header-cell-pinnable': pinnable,
          'mantine-datatable-header-cell-resizable': resizable,
          'mantine-datatable-header-cell-resizable-last': resizable && lastColumn,
        },
        className
      )}
      style={[
        // Resizable headers don't lock the width (that would fight drag gestures),
        // but a declared `maxWidth` still caps the column.
        getColumnWidthStyle(width, maxWidth, !resizable, !!(ellipsis || noWrap)),
        style,
        pinnedInfo && {
          position: 'sticky',
          [pinnedInfo.position]: pinnedInfo.offset,
          overflow: 'visible',
        },
      ]}
      aria-sort={
        sortable && sortStatus?.columnAccessor === accessor
          ? sortStatus.direction === 'desc'
            ? 'descending'
            : 'ascending'
          : undefined
      }
      onClick={sortAction}
      ref={columnRef}
    >
      <Group className="mantine-datatable-header-cell-sortable-group" justify="space-between" wrap="nowrap">
        <Flex
          align="center"
          w="100%"
          className={clsx({
            'mantine-datatable-header-cell-draggable': draggable,
            'mantine-datatable-header-cell-drag-over': dragOver,
          })}
          draggable={draggable}
          onDragStart={draggable ? handleColumnDragStart : undefined}
          onDragEnter={draggable ? handleColumnDragEnter : undefined}
          onDragOver={draggable ? handleColumnDragOver : undefined}
          onDrop={draggable ? handleColumnDrop : undefined}
          onDragLeave={draggable ? handleColumnDragLeave : undefined}
        >
          {draggable ? (
            <Center role="img" aria-label="Drag column">
              <ActionIcon
                className="mantine-datatable-header-cell-draggable-action-icon"
                variant="subtle"
                size="xs"
                onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                  e.stopPropagation();
                }}
              >
                <IconGripVertical />
              </ActionIcon>
            </Center>
          ) : null}
          <Box
            className={clsx(
              'mantine-datatable-header-cell-sortable-text',
              {
                [TEXT_ALIGN_LEFT]: textAlign === 'left',
                [TEXT_ALIGN_CENTER]: textAlign === 'center',
                [TEXT_ALIGN_RIGHT]: textAlign === 'right',
              },
              NOWRAP,
              ELLIPSIS
            )}
            title={tooltip}
            // The title is the sort button rather than the whole header cell, so that the cell keeps its
            // column header role and the other header controls (drag handle, pin menu, toggle and filter
            // buttons) aren't nested inside a button
            role={sortable ? 'button' : undefined}
            tabIndex={sortable ? 0 : undefined}
            onKeyDown={
              sortable
                ? (e) => {
                    // ignore key presses bubbling up from interactive elements in a custom title
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      // prevent the page from scrolling when activating with the Space key
                      e.preventDefault();
                      sortAction?.();
                    }
                  }
                : undefined
            }
          >
            {text}
          </Box>
        </Flex>
        {pinnable ? <DataTablePinnableDropdown currentPinned={currentPinned} onPinChange={handlePinChange} /> : null}
        {toggleable ? (
          <Center className="mantine-datatable-header-cell-toggleable-icon" role="img" aria-label="Toggle column">
            <ActionIcon size="xs" variant="light" onClick={handleColumnToggle}>
              <IconX />
            </ActionIcon>
          </Center>
        ) : null}
        {sortable || sortStatus?.columnAccessor === accessor ? (
          sortStatus?.columnAccessor === accessor ? (
            <Center
              className={clsx('mantine-datatable-header-cell-sortable-icon', {
                'mantine-datatable-header-cell-sortable-icon-reversed': sortStatus.direction === 'desc',
              })}
              role="img"
              aria-label={
                sortStatus.direction === 'desc'
                  ? (sortLabels?.descending ?? 'Sorted descending')
                  : (sortLabels?.ascending ?? 'Sorted ascending')
              }
            >
              {sortIcons?.sorted || <IconArrowUp />}
            </Center>
          ) : (
            <Center
              className="mantine-datatable-header-cell-sortable-unsorted-icon"
              role="img"
              aria-label={sortLabels?.unsorted ?? 'Not sorted'}
            >
              {sortIcons?.unsorted || <IconArrowsVertical />}
            </Center>
          )
        ) : null}
        {filter ? (
          <DataTableHeaderCellFilter
            filterPopoverProps={filterPopoverProps}
            isActive={!!filtering}
            filterButtonLabel={filterButtonLabel ?? (tooltip ? `Filter ${tooltip}` : 'Filter')}
            filterIcons={filterIcons}
            filterPopoverDisableClickOutside={filterPopoverDisableClickOutside}
          >
            {filter}
          </DataTableHeaderCellFilter>
        ) : null}
      </Group>
      {resizable && accessor !== '__selection__' ? (
        <DataTableResizableHeaderHandle
          accessor={accessor as string}
          columnRef={columnRef}
          independentColumnResizing={independentColumnResizing}
        />
      ) : null}
    </TableTh>
  );
}
