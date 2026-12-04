import { useLocalStorage } from '@mantine/hooks';
import { useEffect, useMemo } from 'react';
import type { DataTableColumn } from '../types/DataTableColumn';
import { alignColumnsState, hasStringAccessor, sanitizeStoredArray } from '../utils';

export type DataTableColumnToggle = {
  accessor: string;
  defaultToggle: boolean;
  toggleable: boolean;
  toggled: boolean;
};

/**
 * Hook to handle column visibility toggling with localStorage persistence.
 * @see https://icflorescu.github.io/mantine-datatable/examples/column-dragging-and-toggling/
 */
export function useDataTableColumnToggle<T>({
  key,
  columns = [],
  getInitialValueInEffect = true,
}: {
  /**
   * The key to use in localStorage to store the columns toggle state.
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
  readonly columnsToggle: DataTableColumnToggle[];
  readonly setColumnsToggle: (toggle: DataTableColumnToggle[]) => void;
  readonly resetColumnsToggle: () => void;
} {
  // Default columns toggle state
  const defaultColumnsToggle = useMemo(
    () =>
      columns?.map((column) => ({
        accessor: column.accessor as string,
        defaultToggle: column.defaultToggle ?? true,
        toggleable: column.toggleable as boolean,
        toggled: column.defaultToggle === undefined ? true : column.defaultToggle,
      })) as DataTableColumnToggle[],
    [columns]
  );

  const [storedColumnsToggle, _setColumnsToggle] = useLocalStorage<DataTableColumnToggle[]>({
    key: key ? `${key}-columns-toggle` : '',
    defaultValue: key ? defaultColumnsToggle : undefined,
    getInitialValueInEffect,
  });

  // Guard against malformed persisted state (e.g. a non-array value propagated
  // across tabs via the `storage` event) before any `.map()` / `.forEach()` call.
  const columnsToggle = sanitizeStoredArray<DataTableColumnToggle>(
    storedColumnsToggle,
    defaultColumnsToggle,
    hasStringAccessor
  );

  function setColumnsToggle(toggle: DataTableColumnToggle[]) {
    if (key) {
      _setColumnsToggle(toggle);
    }
  }

  // Align stored toggle state with current column definitions: drop accessors
  // that no longer exist, insert accessors added since last persisted state at
  // their position in the definitions (the header menu lists columns in this order).
  const alignedColumnsToggle = useMemo(() => {
    if (!columnsToggle) return defaultColumnsToggle;
    return alignColumnsState(
      columnsToggle,
      columns,
      (toggle) => toggle.accessor,
      (col) => ({
        accessor: col.accessor as string,
        defaultToggle: col.defaultToggle ?? true,
        toggleable: col.toggleable as boolean,
        toggled: col.defaultToggle === undefined ? true : col.defaultToggle,
      })
    );
  }, [columnsToggle, columns, defaultColumnsToggle]);

  // Persist alignment in an effect — never set state during render
  useEffect(() => {
    if (!key) return;
    if (!columnsToggle) return;
    if (JSON.stringify(alignedColumnsToggle) !== JSON.stringify(columnsToggle)) {
      _setColumnsToggle(alignedColumnsToggle);
    }
  }, [key, alignedColumnsToggle, columnsToggle, _setColumnsToggle]);

  const resetColumnsToggle = () => {
    setColumnsToggle(defaultColumnsToggle);
  };

  // Without a key nothing is persisted, so never read from localStorage (see #845)
  if (!key) {
    return {
      columnsToggle: defaultColumnsToggle,
      setColumnsToggle,
      resetColumnsToggle,
    } as const;
  }

  return {
    columnsToggle: alignedColumnsToggle,
    setColumnsToggle,
    resetColumnsToggle,
  } as const;
}
