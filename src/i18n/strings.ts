import { useTranslation } from "react-i18next";
import i18n from ".";
import type en from "./locales/en";

type Resources = typeof en;

/**
 * A whole block of a namespace as an object (`copy.title`, `copy.code.back`),
 * in the current language, falling back to English. For pages whose copy is
 * passed around as one object; single strings, interpolation and plurals use
 * `t()`. Re-renders when the language changes.
 */
export function useStrings<
  NS extends keyof Resources,
  K extends keyof Resources[NS],
>(ns: NS, key: K): Resources[NS][K] {
  const { i18n } = useTranslation(ns);
  const lng = i18n.resolvedLanguage ?? i18n.language;
  const value =
    i18n.getResource(lng, ns, String(key)) ??
    i18n.getResource("en", ns, String(key));
  return value as Resources[NS][K];
}

/** Fill a `{{name}}` template from `useStrings` with the library's own
 * interpolation (so formatting options behave as in `t()`). */
export function fill(template: string, values: Record<string, unknown>) {
  const lng = i18n.resolvedLanguage ?? i18n.language;
  return i18n.services.interpolator.interpolate(template, values, lng, {});
}
