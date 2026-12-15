import { meQueryKey } from "@/api/hooks/useMe";
import { updatePreferences } from "@/api/services/accountService";
import type { Me } from "@/types/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import i18n from ".";
import { isLocale, storeLocale, storedLocale, type Locale } from "./storage";

export { isLocale } from "./storage";
export type { Locale } from "./storage";

/** The language on screen now. */
export function useAppLocale(): Locale {
  const { i18n: instance } = useTranslation();
  const lng = instance.resolvedLanguage ?? instance.language;
  return isLocale(lng) ? lng : "en";
}

/** Read the current language outside React (formatters, the API client). */
export const currentLocale = (): Locale => {
  const lng = i18n.resolvedLanguage ?? i18n.language;
  return isLocale(lng) ? lng : "en";
};

/** Show `locale` now: i18next, `<html lang>`. */
export function applyLocale(locale: Locale) {
  if (i18n.language !== locale) void i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
}

/**
 * Change the language. Signed in, the choice is saved to the account
 * (`PATCH /me/preferences`) and follows the person to every device; signed
 * out, it stays in this browser.
 */
export function useChangeLocale() {
  const queryClient = useQueryClient();
  return useCallback(
    async (locale: Locale) => {
      storeLocale(locale);
      const me = queryClient.getQueryData<Me | null>(meQueryKey);
      if (!me) {
        applyLocale(locale);
        return;
      }
      const previous = currentLocale();
      applyLocale(locale);
      try {
        const next = await updatePreferences({ locale });
        queryClient.setQueryData(meQueryKey, next);
      } catch (err) {
        applyLocale(previous);
        throw err;
      }
    },
    [queryClient]
  );
}

/** Show `next` for this visit without remembering it, unless the person
 * already picked a language (an admission form's first language, pilot D7). */
export function suggestLocale(next: Locale) {
  if (storedLocale() !== null || currentLocale() === next) return;
  applyLocale(next);
}
