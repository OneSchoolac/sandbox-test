export type SortDirection = "asc" | "desc";

/**
 * Compares two roll numbers. Students without a roll always come last, whichever
 * the direction; `tieBreak` orders equal rolls (e.g. by name).
 */
export function compareRoll(
  a: number | null | undefined,
  b: number | null | undefined,
  direction: SortDirection = "asc",
  tieBreak = 0
): number {
  const hasA = a !== null && a !== undefined;
  const hasB = b !== null && b !== undefined;
  if (!hasA || !hasB) return hasA === hasB ? tieBreak : hasA ? -1 : 1;
  const diff = direction === "asc" ? a - b : b - a;
  return diff || tieBreak;
}

/**
 * A copy of `rows` ordered by roll (stable for equal rolls). Rolls repeat across
 * sections, so a list spanning sections passes `sectionOf`: sections stay in
 * name order and the direction applies to the rolls inside each.
 */
export function sortByRoll<T>(
  rows: readonly T[],
  rollOf: (row: T) => number | null | undefined,
  direction: SortDirection = "asc",
  sectionOf?: (row: T) => string | null | undefined
): T[] {
  return [...rows].sort(
    (a, b) =>
      (sectionOf
        ? (sectionOf(a) ?? "").localeCompare(sectionOf(b) ?? "", undefined, {
            numeric: true,
          })
        : 0) || compareRoll(rollOf(a), rollOf(b), direction)
  );
}

/** `aria-sort` value for a sortable header cell. */
export function ariaSort(
  direction: SortDirection | false
): "ascending" | "descending" | "none" {
  return direction === "asc"
    ? "ascending"
    : direction === "desc"
      ? "descending"
      : "none";
}
