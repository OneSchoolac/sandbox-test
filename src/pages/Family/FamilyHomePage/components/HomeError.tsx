import Button from "@/components/common/Button";
import { DelightBoundary } from "@/components/delight/DelightBoundary";
import { IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

/** Error: plain (level 0, no Pip), localized, with Retry (FD-B-09). */
export function HomeError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation("family");
  return (
    <DelightBoundary max={0}>
      <div
        role="alert"
        className="bg-card grid justify-items-start gap-3 rounded-xl border p-5"
      >
        <div>
          <p className="font-semibold">{t("error.title")}</p>
          <p className="text-muted-foreground text-sm">{t("error.hint")}</p>
        </div>
        <Button variant="outline" onClick={onRetry}>
          <IconRefresh />
          {t("error.retry")}
        </Button>
      </div>
    </DelightBoundary>
  );
}
