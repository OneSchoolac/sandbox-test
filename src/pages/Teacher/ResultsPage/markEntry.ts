/** Keeps only digits and one decimal point, so the box never holds "e", "-" or "4..5". */
export function sanitizeMark(value: string): string {
  const cleaned = value.replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  return dot === -1 ? cleaned : `${cleaned.slice(0, dot + 1)}${cleaned.slice(dot + 1).replace(/\./g, "")}`;
}

/**
 * True when no further digit could still give a valid mark, so the cursor can
 * jump to the next box. Out of 100: "7" waits (70 is possible), "75" jumps,
 * "10" waits (100 is possible), "100" jumps, "0" jumps. Out of 30: "3" waits,
 * "4" jumps. A mark over full marks, or one with a decimal point, never jumps:
 * the teacher fixes it or presses Enter.
 */
export function isMarkComplete(value: string, max: number): boolean {
  if (value === "" || value.includes(".") || max <= 0) return false;
  const mark = Number(value);
  if (!Number.isFinite(mark) || mark > max) return false;
  if (mark === 0) return true;
  // Full marks like 12.5: "12" could still become 12.5.
  if (!Number.isInteger(max) && mark === Math.floor(max)) return false;
  return mark * 10 > max;
}
