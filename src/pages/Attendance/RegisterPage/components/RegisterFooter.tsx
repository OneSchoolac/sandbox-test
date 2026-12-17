import { IconWifiOff } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { RecordStatus } from "@/api/services/attendanceService";
import Button from "@/components/common/Button";
import { RECORD_STATUSES, recordTone } from "@/components/Attendance/rollCall";
import { formatCount } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";

type RegisterFooterProps = {
  counts: Record<RecordStatus, number>;
  lateEnabled: boolean;
  online: boolean;
  editable: boolean;
  submitted: boolean;
  saving: boolean;
  onSubmit: () => void;
};

/** Fixed at the bottom: live counts (AT-T-06) and Submit. */
export function RegisterFooter({
  counts,
  lateEnabled,
  online,
  editable,
  submitted,
  saving,
  onSubmit,
}: RegisterFooterProps) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  // Late drops out when the school switched it off (and nobody is still marked late).
  const shown = RECORD_STATUSES.filter(
    (s) => s !== "late" || lateEnabled || counts.late > 0
  );

  return (
    <div className="bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky bottom-0 z-10 -mx-4 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:-mx-10 md:px-10">
      {!online && (
        <p
          role="status"
          className="text-muted-foreground mb-2 flex items-start gap-2 text-sm"
        >
          <IconWifiOff className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t("register.offline")}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <dl
          className={cn(
            "grid min-w-0 flex-1 gap-1 text-center",
            shown.length === 4 ? "grid-cols-4" : "grid-cols-3"
          )}
          aria-live="polite"
        >
          {shown.map((status) => (
            <div key={status} className="min-w-0">
              <dt className="text-muted-foreground truncate text-xs">
                {t(`register.statuses.${status}`)}
              </dt>
              <dd
                className={cn(
                  "text-lg font-bold tabular-nums",
                  toneTextClass[recordTone[status]]
                )}
              >
                {formatCount(counts[status], locale)}
              </dd>
            </div>
          ))}
        </dl>
        {editable && (
          <Button
            size="lg"
            className="h-12 w-full px-6 sm:w-auto"
            disabled={saving || !online}
            onClick={onSubmit}
          >
            {saving
              ? t("register.submitting")
              : submitted
                ? t("register.saveCorrection")
                : t("register.submit")}
          </Button>
        )}
      </div>
    </div>
  );
}
