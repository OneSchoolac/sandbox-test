import { sortByRoll, type SortDirection } from "@/lib/rollSort";
import { useState } from "react";

/**
 * Student lists are ordered by roll, ascending, by default; `toggle` flips the
 * direction (wire it to a `SortHeader`). Rows without a roll stay last.
 * `sorted` is a fresh array each render: memoize it before giving it to TanStack Table.
 */
export function useRollSort<T>(
  rows: readonly T[],
  rollOf: (row: T) => number | null | undefined,
  sectionOf?: (row: T) => string | null | undefined
) {
  const [direction, setDirection] = useState<SortDirection>("asc");
  return {
    sorted: sortByRoll(rows, rollOf, direction, sectionOf),
    direction,
    toggle: () => setDirection((d) => (d === "asc" ? "desc" : "asc")),
  };
}
