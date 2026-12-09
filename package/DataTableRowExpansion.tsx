import { Collapse, TableTd, TableTr } from '@mantine/core';
import type { JSX } from 'react';
import { useRowExpansionStatus } from './hooks';
import type { DataTableRowExpansionCollapseProps } from './types';

type DataTableRowExpansionProps = {
  open: boolean;
  colSpan: number;
  content: () => React.ReactNode;
  collapseProps: DataTableRowExpansionCollapseProps | undefined;
};

export function DataTableRowExpansion({
  open,
  colSpan,
  content,
  collapseProps,
}: DataTableRowExpansionProps): JSX.Element | null {
  const { expanded, visible, onTransitionEnd } = useRowExpansionStatus(open, collapseProps?.transitionDuration);

  return visible ? (
    <>
      {/* add an empty row to maintain striped rows consistency */}
      <TableTr />
      <TableTr>
        <TableTd className="mantine-datatable-row-expansion-cell" colSpan={colSpan}>
          <Collapse expanded={expanded} {...collapseProps} onTransitionEnd={onTransitionEnd}>
            <div className="mantine-datatable-row-expansion-cell-content">{content()}</div>
          </Collapse>
        </TableTd>
      </TableTr>
    </>
  ) : null;
}
