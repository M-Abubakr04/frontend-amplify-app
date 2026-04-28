export interface MultiSelectOption {
  id: number;
  title: string;
  label?: string;
}

export interface MultiSelectDropdownProps {
  label?: string;
  placeholder?: string;
  options: MultiSelectOption[];
  selected: number[];
  onChange: (selected: number[]) => void;
  className?: string;
  disabled?: boolean;
  maxVisibleSelected?: number;

  isExercise?: boolean;
  isForm?: boolean;
  preferViewportPlacement?: boolean;
}
