import ToggleGroup from "@/components/common/ToggleGroup";
import ToggleGroupItem from "@/components/common/ToggleGroup/ToggleGroupItem";
import { cn } from "@/lib/utils";

export type ChipOption<T extends string> = {
  value: T;
  label: React.ReactNode;
};

type ChipGroupBaseProps<T extends string> = {
  options: ChipOption<T>[];
  "aria-label": string;
  className?: string;
};

type ChipGroupProps<T extends string> = ChipGroupBaseProps<T> &
  (
    | { type: "single"; value: T; onValueChange: (value: T) => void }
    | { type: "multiple"; value: T[]; onValueChange: (value: T[]) => void }
  );

const chipClassName =
  "text-foreground/80 hover:bg-muted h-8 flex-none rounded-full border px-3 font-semibold first:rounded-full last:rounded-full data-[state=on]:border-ring/40 data-[state=on]:bg-ring/10 data-[state=on]:text-ring";

/** Rounded pill toggles: one-of (level filter) or many-of (send channels). */
export function ChipGroup<T extends string>(props: ChipGroupProps<T>) {
  const { options, className } = props;
  const items = options.map((option) => (
    <ToggleGroupItem
      key={option.value}
      value={option.value}
      className={chipClassName}
    >
      {option.label}
    </ToggleGroupItem>
  ));
  const rootClassName = cn("flex-wrap gap-1.5", className);

  if (props.type === "single") {
    return (
      <ToggleGroup
        type="single"
        aria-label={props["aria-label"]}
        value={props.value}
        // Radix sends "" when the active chip is clicked again; keep one selected.
        onValueChange={(value) => value && props.onValueChange(value as T)}
        className={rootClassName}
      >
        {items}
      </ToggleGroup>
    );
  }

  return (
    <ToggleGroup
      type="multiple"
      aria-label={props["aria-label"]}
      value={props.value}
      onValueChange={(value) => props.onValueChange(value as T[])}
      className={rootClassName}
    >
      {items}
    </ToggleGroup>
  );
}
