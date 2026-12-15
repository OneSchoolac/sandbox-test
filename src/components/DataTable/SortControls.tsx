import { FilterSelect } from "@/components/FilterSelect";

type SortOrder = "asc" | "desc";

type SortControlsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  order: SortOrder;
  onOrderChange: (value: SortOrder) => void;
  options: { value: T; label: string }[];
};

const orderOptions = [
  { value: "asc", label: "Ascending" },
  { value: "desc", label: "Descending" },
];

/** Sort controls for lists whose data must be ordered before server pagination. */
export function SortControls<T extends string>({
  value,
  onValueChange,
  order,
  onOrderChange,
  options,
}: SortControlsProps<T>) {
  return (
    <div className="flex items-center gap-2">
      <FilterSelect
        label="Sort"
        value={value}
        onValueChange={(next) => onValueChange(next as T)}
        options={options}
      />
      <FilterSelect
        label="Order"
        hideLabel
        value={order}
        onValueChange={(next) => onOrderChange(next as SortOrder)}
        options={orderOptions}
      />
    </div>
  );
}
