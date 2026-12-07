import { useLocalStorage } from '@mantine/hooks';
import { useEffect, useMemo } from 'react';
import type { DataTableColumn } from '../types/DataTableColumn';
import { alignColumnsState, sanitizeStoredArray } from '../utils';

/**
 * Hook to handle column reordering with localStorage persistence.
 * @see https://icflorescu.github.io/mantine-datatable/examples/column-dragging-and-toggling/
 */
export function useDataTableColumnReorder<T>({
  key,
  columns = [],
  getInitialValueInEffect = true,
}: {
  /**
   * The key to use in localStorage to store the columns order.
   */
  key: string | undefined;
  /**
   * Columns definitions.
   */
  columns: DataTableColumn<T>[];
  /**
   * If set to true, value will be updated in useEffect after mount.
   * @default true
   */
  getInitialValueInEffect?: boolean;
}): {
  readonly columnsOrder: string[];
  readonly setColumnsOrder: (order: string[]) => void;
  readonly resetColumnsOrder: () => void;
} {
  // Default columns order is the order of the columns in the array
  const defaultColumnsOrder = useMemo(
    () => (columns ? (columns.map((column) => column.accessor) as string[]) : []),
    [columns]
  );

  const [storedColumnsOrder, _setColumnsOrder] = useLocalStorage<string[]>({
    key: key ? `${key}-columns-order` : '',
    defaultValue: key ? defaultColumnsOrder : undefined,
    getInitialValueInEffect,
  });

  // Guard against malformed persisted state (e.g. a non-array value propagated
  // across tabs via the `storage` event) before any `.map()` / `.forEach()` call.
  const columnsOrder = sanitizeStoredArray<string>(
    storedColumnsOrder,
    defaultColumnsOrder as string[],
    (item) => typeof item === 'string'
  );

  function setColumnsOrder(order: string[]) {
    if (key) {
      _setColumnsOrder(order);
    }
  }

  // Align stored order with current column definitions: drop accessors that no
  // longer exist, insert accessors added since last persisted state at their
  // position in the definitions.
  const alignedColumnsOrder = useMemo(() => {
    if (!columnsOrder) return defaultColumnsOrder;
    return alignColumnsState(
      columnsOrder,
      columns,
      (accessor) => accessor,
      (column) => column.accessor as string
    );
  }, [columnsOrder, columns, defaultColumnsOrder]);

  // Persist alignment in an effect — never set state during render
  useEffect(() => {
    if (!key) return;
    if (!columnsOrder) return;
    if (JSON.stringify(alignedColumnsOrder) !== JSON.stringify(columnsOrder)) {
      _setColumnsOrder(alignedColumnsOrder);
    }
  }, [key, alignedColumnsOrder, columnsOrder, _setColumnsOrder]);

  const resetColumnsOrder = () => {
    setColumnsOrder(defaultColumnsOrder);
  };

  // Without a key nothing is persisted, so never read from localStorage (see #845)
  if (!key) {
    return {
      columnsOrder: defaultColumnsOrder,
      setColumnsOrder,
      resetColumnsOrder,
    } as const;
  }

  return {
    columnsOrder: alignedColumnsOrder,
    setColumnsOrder,
    resetColumnsOrder,
  } as const;
}
