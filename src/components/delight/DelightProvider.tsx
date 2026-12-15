import { useMe } from "@/api/hooks/useMe";
import { useMemo, type ReactNode } from "react";
import { DelightContext, type DelightLevel } from "./context";
import { useReducedMotion } from "./useDelight";

/**
 * The family shell's delight layer (family-dashboard spec §Design-theme
 * refinements). Playful effects come from `/me.settings.playful_effects`
 * (school mode + the user's own switch); `prefers-reduced-motion` always
 * turns motion off. v1 uses CSS transitions only: `data-motion="off"` on
 * the wrapper stops them (see index.css).
 */
export function DelightProvider({
  level = 2,
  children,
}: {
  level?: DelightLevel;
  children: ReactNode;
}) {
  const { data: me } = useMe();
  const reduced = useReducedMotion();
  const playful = me?.settings?.playful_effects.enabled ?? false;
  const value = useMemo(
    () => ({ level, playful, motion: playful && !reduced }),
    [level, playful, reduced]
  );
  return (
    <DelightContext.Provider value={value}>
      <div
        data-slot="delight"
        data-motion={value.motion ? "on" : "off"}
        className="contents"
      >
        {children}
      </div>
    </DelightContext.Provider>
  );
}
