import { useContext, useSyncExternalStore } from "react";
import { DelightContext, type Delight } from "./context";

/** What delight the current area allows (level, Pip, motion). */
export const useDelight = (): Delight => useContext(DelightContext);

const QUERY = "(prefers-reduced-motion: reduce)";

const subscribe = (notify: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

/** The device asks for reduced motion (live: follows the OS setting). */
export const useReducedMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
