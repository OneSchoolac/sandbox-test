import { cn } from "@/lib/utils";
import { Item, Root } from "@radix-ui/react-radio-group";

export type ChoiceOption<T extends string> = {
  value: T;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Extra line between title and description, e.g. a price. */
  meta?: React.ReactNode;
  /** Shown but not selectable, e.g. a role with no seats left. */
  disabled?: boolean;
};

type ChoiceCardsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  options: ChoiceOption<T>[];
  "aria-label": string;
  /** Show the radio dot in the corner (plan cards). */
  indicator?: boolean;
  className?: string;
};

/** Radio group rendered as selectable cards (export format, plans). */
export function ChoiceCards<T extends string>({
  value,
  onValueChange,
  options,
  indicator = false,
  className,
  ...props
}: ChoiceCardsProps<T>) {
  return (
    <Root
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      aria-label={props["aria-label"]}
      className={cn("grid gap-3", className)}
    >
      {options.map((option) => (
        <Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className="group bg-card disabled:cursor-not-allowed disabled:opacity-50 hover:border-foreground/20 focus-visible:ring-ring/50 data-[state=checked]:border-ring data-[state=checked]:bg-ring/5 relative flex flex-col items-start gap-1 rounded-lg border p-4 text-left outline-none focus-visible:ring-[3px] data-[state=checked]:ring-1 data-[state=checked]:ring-ring"
        >
          <span className="flex w-full items-start justify-between gap-3">
            <span className="font-semibold">{option.title}</span>
            {indicator && (
              <span className="border-input group-data-[state=checked]:border-ring flex size-4.5 shrink-0 items-center justify-center rounded-full border">
                <span className="bg-ring hidden size-2.5 rounded-full group-data-[state=checked]:block" />
              </span>
            )}
          </span>
          {option.meta && (
            <span className="text-xl font-bold tracking-tight">
              {option.meta}
            </span>
          )}
          {option.description && (
            <span className="text-muted-foreground text-xs leading-relaxed">
              {option.description}
            </span>
          )}
        </Item>
      ))}
    </Root>
  );
}
