import ToggleGroup from "@/components/common/ToggleGroup";
import ToggleGroupItem from "@/components/common/ToggleGroup/ToggleGroupItem";
import { setLocale, useLocale, type Locale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

/** English ↔ বাংলা switch for public pages (Figma 00.01). */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale();

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={locale}
      onValueChange={(value) => value && setLocale(value as Locale)}
      aria-label="Language"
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
