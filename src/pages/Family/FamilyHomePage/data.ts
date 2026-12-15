import type { Tone } from "@/lib/tones";

/** Shortcuts on the family home, in nav order. */
export const SHORTCUTS = ["results", "routine", "calendar", "notices"] as const;

/** Time-of-day greeting key in the `family` namespace. */
export const greetingKey = (now: Date) => {
  const hour = now.getHours();
  if (hour < 12) return "greeting.morning" as const;
  if (hour < 17) return "greeting.afternoon" as const;
  return "greeting.evening" as const;
};

// Each child keeps a colour (FD-G-04), from `color_index`. The one local
// tone map for child colours (CLAUDE.md rule 3).
const CHILD_TONES: Tone[] = ["brand", "purple", "teal", "pink", "warning"];
const CHILD_STRIPES = [
  "border-l-blue-500",
  "border-l-violet-500",
  "border-l-teal-500",
  "border-l-pink-500",
  "border-l-orange-500",
];

export const childTone = (index: number) =>
  CHILD_TONES[index % CHILD_TONES.length];
export const childStripe = (index: number) =>
  CHILD_STRIPES[index % CHILD_STRIPES.length];
