import { IconPlayerPlay, IconRefresh } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import { formatAgo, formatCount } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";

type LiveStatusProps = {
  /** When the last answer arrived (local ms, React Query `dataUpdatedAt`); 0 = none yet. */
  updatedAt: number;
  seconds: number;
  paused: boolean;
  fetching: boolean;
  onRefresh: () => void;
  onResume: () => void;
};

/** "Updated 2 minutes ago · Refreshes every 60 s" with a refresh (or resume) button. */
export function LiveStatus({
  updatedAt,
  seconds,
  paused,
  fetching,
  onRefresh,
  onResume,
}: LiveStatusProps) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  // Its own clock, so "2 minutes ago" moves between polls (and while paused).
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const at = new Date(updatedAt);
  const updated = !updatedAt
    ? null
    : now.getTime() - updatedAt < 10_000
      ? t("live.updatedJustNow")
      : t("live.updated", { ago: formatAgo(at, now, locale) });
  return (
    <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <span aria-live="polite">
        {paused
          ? t("live.paused")
          : [updated, t("live.every", { n: formatCount(seconds, locale) })]
              .filter(Boolean)
              .join(" · ")}
      </span>
      {paused ? (
        <Button type="button" variant="outline" size="sm" onClick={onResume}>
          <IconPlayerPlay aria-hidden />
          {t("live.resume")}
        </Button>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          disabled={fetching}
          onClick={onRefresh}
        >
          <IconRefresh
            className={cn("size-4", fetching && "animate-spin")}
            aria-hidden
          />
          <span className="sr-only">{t("live.refresh")}</span>
        </Button>
      )}
    </div>
  );
}
