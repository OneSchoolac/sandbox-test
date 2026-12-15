import { useMemo, type ReactNode } from "react";
import { DelightContext, type DelightLevel } from "./context";
import { useDelight } from "./useDelight";

/**
 * Caps delight for a plain area: fees, errors, alerts and auth are level 0
 * (no Pip, no motion); results and calendar are level 1.
 */
export function DelightBoundary({
  max,
  children,
}: {
  max: DelightLevel;
  children: ReactNode;
}) {
  const outer = useDelight();
  const value = useMemo(() => {
    const level = Math.min(outer.level, max) as DelightLevel;
    return {
      level,
      playful: outer.playful && level > 0,
      motion: outer.motion && level > 1,
    };
  }, [outer, max]);
  return (
    <DelightContext.Provider value={value}>
      <div
        data-slot="delight-boundary"
        data-motion={value.motion ? "on" : "off"}
        className="contents"
      >
        {children}
      </div>
    </DelightContext.Provider>
  );
}
