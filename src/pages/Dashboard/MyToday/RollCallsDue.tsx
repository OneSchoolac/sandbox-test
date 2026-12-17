import { Link } from "@tanstack/react-router";
import { IconChevronRight, IconClipboardCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { RollCallsToday } from "@/api/services/attendanceService";
import { rollCallTitle } from "@/components/Attendance/rollCall";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCount } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";

/** My Today: roll calls still to take and the next one (AT-T-02). Gone once all are submitted. */
export function RollCallsDue({ today }: { today: RollCallsToday | undefined }) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  if (!today?.next || today.pending === 0) return null;
  const next = today.next;

  return (
    <Link
      to="/attendance/roll-calls/$key"
      params={{ key: next.key }}
      className="hover:bg-muted/50 focus-visible:ring-ring/50 flex min-h-14 items-center gap-3 border-b px-5 py-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
    >
      <IconClipboardCheck
        className="text-muted-foreground size-5 shrink-0"
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">
          {t("myToday.pending", {
            count: today.pending,
            n: formatCount(today.pending, locale),
          })}
        </span>
        <span className="text-muted-foreground block truncate">
          {t("myToday.next", { label: rollCallTitle(t, next, locale) })}
        </span>
      </span>
      <StatusBadge tone="warning">{t("myToday.take")}</StatusBadge>
      <IconChevronRight
        className="text-muted-foreground size-4 shrink-0"
        aria-hidden
      />
    </Link>
  );
}
