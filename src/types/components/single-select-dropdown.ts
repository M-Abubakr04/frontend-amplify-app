export interface SingleSelectOption {
  id: string;
  title: string;
}

export interface SingleSelectDropdownProps {
  label?: string;
  placeholder?: string;
  options: SingleSelectOption[];
  /** Selected option id, or null */
  value: string | null;
  onChange: (id: string | null) => void;
  className?: string;
  disabled?: boolean;
  /**
   * When true, the search box does not filter `options` locally — parent supplies options
   * (e.g. server search). Use with `searchValue` + `onSearchChange`.
   */
  serverSearch?: boolean;
  searchValue?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  /** Show spinner in the list area */
  loading?: boolean;
  /** Message when `options.length === 0` (and not loading) */
  emptyMessage?: string;
}
