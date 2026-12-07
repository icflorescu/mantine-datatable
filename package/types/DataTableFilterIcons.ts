export type DataTableFilterIcons = {
  /**
   * Icon to display when no filter is in effect (i.e. the column's `filtering` property is not `true`).
   */
  unfiltered?: React.ReactNode;
  /**
   * Icon to display when a filter is in effect (i.e. the column's `filtering` property is `true`).
   */
  filtered?: React.ReactNode;
};
