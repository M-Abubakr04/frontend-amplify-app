export interface SearchableDropdownOption {
  id: number;
  label: string;
}

export interface SearchableDropdownProps {
  options: SearchableDropdownOption[];
  value: number | null;
  onChange: (id: number | null) => void;
  placeholder?: string;
  /** Used as the dropdown header title */
  title?: string;
  align?: "left" | "right";
  className?: string;
}
