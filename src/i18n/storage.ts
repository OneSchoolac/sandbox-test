export type Locale = "en" | "bn";

export const LOCALES: readonly Locale[] = ["en", "bn"];
const STORAGE_KEY = "os-locale";

export const isLocale = (value: unknown): value is Locale =>
  value === "en" || value === "bn";

/** The language picked before sign-in (browser only). */
export function storedLocale(): Locale | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

export function storeLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage blocked: the choice still holds for this tab.
  }
}

export const initialLocale = (): Locale => storedLocale() ?? "en";

const PICKED_KEY = "os-locale-picked";

/** The visitor chose a language on a public page (before signing in). */
export function markPickedBeforeSignIn() {
  try {
    localStorage.setItem(PICKED_KEY, "1");
  } catch {
    // Storage blocked: nothing to carry over.
  }
}

/** Read and clear the "picked before sign-in" mark. */
export function takePickedBeforeSignIn(): boolean {
  try {
    const picked = localStorage.getItem(PICKED_KEY) === "1";
    localStorage.removeItem(PICKED_KEY);
    return picked;
  } catch {
    return false;
  }
}
