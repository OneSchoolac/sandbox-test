import { useMe } from "@/api/hooks/useMe";
import { useDelight } from "@/components/delight/useDelight";
import { Mascot } from "@/components/Mascot";
import { useTranslation } from "react-i18next";
import { greetingKey } from "../data";

/** "Good evening, Salma" (L2). Pip waves only with playful effects on, and
 * only when the caller says this screen's one Pip belongs here. */
export function Greeting({ intro, pip }: { intro: string; pip: boolean }) {
  const { t } = useTranslation("family");
  const { data: me } = useMe();
  const delight = useDelight();
  const firstName = me?.user.name.trim().split(/\s+/)[0] ?? "";
  return (
    <header className="flex items-center gap-3">
      {pip && delight.playful && delight.level >= 2 && (
        <Mascot pose="wave" size="sm" />
      )}
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">
          {t(greetingKey(new Date()), { name: firstName })}
        </h1>
        <p className="text-muted-foreground text-sm">{intro}</p>
      </div>
    </header>
  );
}
