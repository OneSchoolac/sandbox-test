import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { cn } from "@/lib/utils";

export type FilterOption = {
  value: string;
  label: string;
  /** Shown right-aligned in the list, e.g. institutes per division. */
  count?: number;
  /** Trigger text when this option is selected ("All" for "All divisions"). */
  short?: string;
};

type FilterSelectProps = {
  /** Prefix shown in the trigger, e.g. "Division" → "Division: All". Always the accessible name. */
  label: string;
  /** Show only the selected option (e.g. "Last 30 days") instead of "Label: Selected". */
  hideLabel?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
  value: string;
  onValueChange: (value: string) => void;
  options: FilterOption[];
  className?: string;
};

export function FilterSelect({
  label,
  hideLabel = false,
  icon: Icon,
  value,
  onValueChange,
  options,
  className,
}: FilterSelectProps) {
  const selected = options.find((option) => option.value === value);
  const selectedText = selected?.short ?? selected?.label ?? "";

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        aria-label={label}
        className={cn("data-[size=default]:h-9.5 font-semibold", className)}
      >
        <span className="flex items-center gap-2">
          {Icon && <Icon className="text-muted-foreground size-4" />}
          {hideLabel ? selectedText : `${label}: ${selectedText}`}
        </span>
      </SelectTrigger>
      <SelectContent className="min-w-56">
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            // Let the item text span grow so the count sits on the right.
            className="pr-9 [&>span:last-child]:flex-1"
          >
            <span className="flex w-full items-center justify-between gap-6">
              {option.label}
              {option.count !== undefined && (
                <span className="text-muted-foreground text-xs tabular-nums">
                  {option.count}
                </span>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
