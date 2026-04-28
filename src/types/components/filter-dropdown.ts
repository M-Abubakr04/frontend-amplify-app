export interface FilterDropdownProps {
  portalId: string;
  label: string;
  options: { id: number; label: string }[];
  selected: number[];
  onChange: (ids: number[]) => void;
  /**
   * When set (e.g. `0` = "All"), selecting this option alone means "all";
   * selecting any other option drops this id from the selection (and vice versa).
   */
  exclusiveAllOptionId?: number;
}

export interface SortIndicatorProps {
  field: string;
  sort: string;
  sortBy: "asc" | "desc";
}
