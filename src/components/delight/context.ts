import { createContext } from "react";

/** Delight levels (docs/design-themes/02): 0 plain … 3 most playful. */
export type DelightLevel = 0 | 1 | 2 | 3;

export type Delight = {
  /** Highest level allowed here (a `DelightBoundary` lowers it). */
  level: DelightLevel;
  /** Playful effects are on for this user (school mode + own choice). Pip
   * and celebrations are hidden when off. */
  playful: boolean;
  /** Animation allowed: playful on and the device doesn't ask for reduced
   * motion. Without it everything renders static. */
  motion: boolean;
};

/** Outside a family shell: plain, no motion (admin and teacher screens). */
export const DelightContext = createContext<Delight>({
  level: 1,
  playful: false,
  motion: false,
});
