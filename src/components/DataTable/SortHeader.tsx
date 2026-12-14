import type { SortDirection } from "@/lib/rollSort";
import { cn } from "@/lib/utils";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

type SortHeaderProps = {
  label: string;
  /** Current direction, or `false` when the list is sorted by something else. */
  direction: SortDirection | false;
  onToggle: () => void;
  className?: string;
};

/**
 * Clickable column header for a client- or server-sorted list. Put it inside the
 * header cell and set `aria-sort` on the cell with `ariaSort(direction)`.
 */
export function SortHeader({
  label,
  direction,
  onToggle,
  className,
}: SortHeaderProps) {
  const Icon =
    direction === "asc"
      ? ArrowUp
      : direction === "desc"
        ? ArrowDown
        : ArrowUpDown;
  const next = direction === "asc" ? "descending" : "ascending";
  return (
    <button
      type="button"
      data-slot="sort-header"
      onClick={onToggle}
      title={`Sort by ${label.toLowerCase()}, ${next}`}
      className={cn(
        "hover:text-foreground focus-visible:outline-ring inline-flex items-center gap-1 rounded-sm focus-visible:outline-2",
        className
      )}
    >
      {label}
      <Icon
        aria-hidden="true"
        className={cn("size-3.5", !direction && "opacity-50")}
      />
      <span className="sr-only">{`, sort ${next}`}</span>
    </button>
  );
}
