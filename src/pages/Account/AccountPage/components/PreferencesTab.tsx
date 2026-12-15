import { errorMessage } from "@/api/errors";
import { meQueryKey, useMe } from "@/api/hooks/useMe";
import { updatePreferences } from "@/api/services/accountService";
import { ChoiceCards } from "@/components/ChoiceCards";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { Switch } from "@/components/common/Switch";
import { useAppLocale, useChangeLocale, type Locale } from "@/i18n/locale";
import { IconConfetti, IconLanguage } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

// i18n spec I18N-01/02: the choice is saved to the account
// (PATCH /me/preferences) and the UI switches with no reload.
function LanguageCard() {
  const { t } = useTranslation(["account", "common"]);
  const locale = useAppLocale();
  const changeLocale = useChangeLocale();
  const [saving, setSaving] = useState(false);

  const onChange = async (next: Locale) => {
    if (next === locale || saving) return;
    setSaving(true);
    try {
      await changeLocale(next);
      toast.success(t("preferences.saved", { lng: next }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="flex items-center gap-2 text-base">
          <IconLanguage className="text-muted-foreground size-4" aria-hidden />
          {t("preferences.languageTitle")}
        </CardTitle>
        <CardDescription>{t("preferences.languageHint")}</CardDescription>
      </CardHeader>
      <CardContent className="py-6">
        <ChoiceCards<Locale>
          aria-label={t("common:language.label")}
          value={locale}
          onValueChange={(next) => void onChange(next)}
          indicator
          className="max-w-lg grid-cols-1 sm:grid-cols-2"
          options={[
            {
              value: "bn",
              title: <span lang="bn">{t("common:language.bn")}</span>,
              disabled: saving,
            },
            {
              value: "en",
              title: <span lang="en">{t("common:language.en")}</span>,
              disabled: saving,
            },
          ]}
        />
      </CardContent>
    </Card>
  );
}

// Institute settings SET-19: the person's own on/off, unless the school
// turns effects off for everyone (then the card is hidden).
function PlayfulCard() {
  const { t } = useTranslation("account");
  const { data: me } = useMe();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const playful = me?.settings?.playful_effects;
  if (!playful?.can_toggle) return null;

  const onChange = async (next: boolean) => {
    setSaving(true);
    try {
      queryClient.setQueryData(
        meQueryKey,
        await updatePreferences({ playful_effects: next })
      );
      toast.success(
        t(next ? "preferences.playfulOn" : "preferences.playfulOff")
      );
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="flex items-center gap-2 text-base">
          <IconConfetti className="text-muted-foreground size-4" aria-hidden />
          {t("preferences.playfulTitle")}
        </CardTitle>
        <CardDescription>{t("preferences.playfulHint")}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4 py-6">
        <label htmlFor="playful-effects" className="text-sm font-medium">
          {t("preferences.playfulLabel")}
        </label>
        <Switch
          id="playful-effects"
          checked={playful.enabled}
          disabled={saving}
          onCheckedChange={(next) => void onChange(next)}
        />
      </CardContent>
    </Card>
  );
}

export function PreferencesTab() {
  return (
    <div className="flex flex-col gap-6">
      <LanguageCard />
      <PlayfulCard />
    </div>
  );
}
