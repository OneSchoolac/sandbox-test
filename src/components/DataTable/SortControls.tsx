type SortControlsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  order: "asc" | "desc";
  onOrderChange: (value: "asc" | "desc") => void;
  options: { value: T; label: string }[];
};

/** Sort controls for lists whose data must be ordered before server pagination. */
export function SortControls<T extends string>({
  value,
  onValueChange,
  order,
  onOrderChange,
  options,
}: SortControlsProps<T>) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <select
        aria-label="Sort by"
        value={value}
        onChange={(event) => onValueChange(event.target.value as T)}
        className="h-9 rounded-lg border border-input bg-card px-3"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <select
        aria-label="Sort order"
        value={order}
        onChange={(event) => onOrderChange(event.target.value as "asc" | "desc")}
        className="h-9 rounded-lg border border-input bg-card px-3"
      >
        <option value="asc">Ascending</option>
        <option value="desc">Descending</option>
      </select>
    </div>
  );
}
