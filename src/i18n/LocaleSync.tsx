import { meQueryKey, useMe } from "@/api/hooks/useMe";
import { updatePreferences } from "@/api/services/accountService";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { applyLocale } from "./locale";
import { storedLocale, takePickedBeforeSignIn } from "./storage";

/**
 * Keeps the UI language on the effective locale: `me.effective_locale` when
 * signed in (user choice → school default → role fallback, resolved by the
 * API), the browser's choice otherwise. Renders nothing.
 *
 * First sign-in (I18N-04): a language picked on a public page is saved to an
 * account that has none yet.
 */
export function LocaleSync() {
  const { data: me } = useMe();
  const queryClient = useQueryClient();
  const target = me ? me.effective_locale : (storedLocale() ?? "en");
  const userId = me?.user.id;
  const saved = me?.locale;

  useEffect(() => {
    if (!userId) return;
    const picked = takePickedBeforeSignIn();
    const choice = storedLocale();
    if (!picked || saved !== null || !choice) return;
    updatePreferences({ locale: choice })
      .then((next) => queryClient.setQueryData(meQueryKey, next))
      .catch(() => {
        // Not saved; the person can pick it on the Account page.
      });
  }, [userId, saved, queryClient]);

  useEffect(() => {
    applyLocale(target);
  }, [target]);

  return null;
}
