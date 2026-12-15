import ToggleGroup from "@/components/common/ToggleGroup";
import ToggleGroupItem from "@/components/common/ToggleGroup/ToggleGroupItem";
import { isLocale, useAppLocale, useChangeLocale } from "@/i18n/locale";
import { markPickedBeforeSignIn } from "@/i18n/storage";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

/** English ↔ বাংলা switch for public pages (Figma 00.01). A choice made here
 * is saved to the account on first sign-in when the account has none (I18N-04). */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useAppLocale();
  const changeLocale = useChangeLocale();
  const { t } = useTranslation();

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={locale}
      onValueChange={(value) => {
        if (!isLocale(value)) return;
        markPickedBeforeSignIn();
        void changeLocale(value);
      }}
      aria-label={t("language.label")}
      className={cn("bg-background", className)}
    >
      <ToggleGroupItem value="en" lang="en" className="px-2.5 text-xs">
        English
      </ToggleGroupItem>
      <ToggleGroupItem value="bn" lang="bn" className="px-2.5 text-xs">
        বাংলা
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
