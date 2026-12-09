// Status / accent palette. The one sanctioned place for palette colors that the
// semantic tokens cannot express (see CLAUDE.md "toneClass").
export type Tone =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "purple"
  | "pink"
  | "teal";

export const toneClass: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  brand: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  success:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  warning:
    "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  purple:
    "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  pink: "bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  teal: "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
};

export const toneDotClass: Record<Tone, string> = {
  neutral: "bg-muted-foreground",
  brand: "bg-blue-600",
  success: "bg-emerald-500",
  warning: "bg-orange-500",
  danger: "bg-red-500",
  purple: "bg-violet-500",
  pink: "bg-pink-500",
  teal: "bg-teal-500",
};

export const toneTextClass: Record<Tone, string> = {
  neutral: "text-muted-foreground",
  brand: "text-blue-700 dark:text-blue-300",
  success: "text-emerald-700 dark:text-emerald-300",
  warning: "text-orange-700 dark:text-orange-300",
  danger: "text-destructive",
  purple: "text-violet-700 dark:text-violet-300",
  pink: "text-pink-700 dark:text-pink-300",
  teal: "text-teal-700 dark:text-teal-300",
};

/** Tinted border + faint fill, e.g. a drop zone that accepted a file. */
export const toneSurfaceClass: Record<Tone, string> = {
  neutral: "border-border bg-muted/40",
  brand: "border-blue-500/40 bg-blue-500/5",
  success: "border-emerald-500/50 bg-emerald-500/5",
  warning: "border-orange-500/50 bg-orange-500/5",
  danger: "border-red-500/50 bg-red-500/5",
  purple: "border-violet-500/50 bg-violet-500/5",
  pink: "border-pink-500/50 bg-pink-500/5",
  teal: "border-teal-500/50 bg-teal-500/5",
};

/** Solid fill with white text, for tiny marks that must read at a glance (crests). */
export const toneSolidClass: Record<Tone, string> = {
  neutral: "bg-muted-foreground text-white",
  brand: "bg-blue-600 text-white",
  success: "bg-emerald-600 text-white",
  warning: "bg-orange-500 text-white",
  danger: "bg-red-600 text-white",
  purple: "bg-violet-600 text-white",
  pink: "bg-pink-600 text-white",
  teal: "bg-teal-600 text-white",
};

/** Inset ring, e.g. a drop target saying yes (success) or no (danger) while dragging. */
export const toneRingClass: Record<Tone, string> = {
  neutral: "ring-muted-foreground",
  brand: "ring-blue-600",
  success: "ring-emerald-500",
  warning: "ring-orange-500",
  danger: "ring-destructive",
  purple: "ring-violet-500",
  pink: "ring-pink-500",
  teal: "ring-teal-500",
};
