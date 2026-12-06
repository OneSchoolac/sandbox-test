import { useSyncExternalStore } from "react";

// UI language for the public pages (docs/prd/identity README §Copy and Bangla).
// No i18n library: each page keeps `{ en, bn }` strings in its own copy.ts.

export type Locale = "en" | "bn";

const STORAGE_KEY = "os-locale";

const read = (): Locale => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "bn" ? "bn" : "en";
  } catch {
    return "en";
  }
};

let locale: Locale = read();
const listeners = new Set<() => void>();

export function setLocale(next: Locale) {
  locale = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage blocked: the choice still holds for this tab.
  }
  document.documentElement.lang = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useLocale = () => useSyncExternalStore(subscribe, () => locale);

/** Picks the strings for the current locale from a `{ en, bn }` copy object. */
export function useCopy<T>(copy: Record<Locale, T>): T {
  return copy[useLocale()];
}
