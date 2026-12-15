import { useCallback } from "react";
import { currentLocale, useAppLocale, type Locale } from "./locale";

// School content in both languages (i18n spec §Schema and API): the API
// returns `name` + `name_bn` and never picks; the client shows Bangla when the
// UI is Bangla and the school entered it, otherwise English (I18N-10/11).

/** The value to show for `locale`. Never blank when English exists. */
export function pickContent(
  en: string | null | undefined,
  bn: string | null | undefined,
  locale: Locale = currentLocale()
): string {
  if (locale === "bn" && bn && bn.trim()) return bn;
  return en ?? bn ?? "";
}

/** `pick(name, name_bn)` for the current UI language. */
export function useContent() {
  const locale = useAppLocale();
  return useCallback(
    (en: string | null | undefined, bn: string | null | undefined) =>
      pickContent(en, bn, locale),
    [locale]
  );
}
