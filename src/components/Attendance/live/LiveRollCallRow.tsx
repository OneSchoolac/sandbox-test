import { Link } from "@tanstack/react-router";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { LiveRollCall } from "@/api/services/attendanceService";
import { StatusBadge } from "@/components/StatusBadge";
import { useAppLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";
import { liveDetail, liveTime, liveTitle, liveTone } from "./live";

type LiveRollCallRowProps = {
  item: LiveRollCall;
  /** Show who takes it (admin view). */
  withTeacher?: boolean;
  /** Extra line under the title, e.g. "Covered by T3". */
  note?: string;
  /** Link to the register; off for rows the viewer can't open. */
  linked?: boolean;
};

/** One roll call: bell time, what and who, its live state. */
export function LiveRollCallRow({
  item,
  withTeacher = false,
  note,
  linked = true,
}: LiveRollCallRowProps) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const detail = liveDetail(t, item, locale, withTeacher);
  const body = (
    <>
      <span
        className={cn(
          "w-20 shrink-0 text-xs tabular-nums sm:w-24",
          item.state === "now"
            ? "text-foreground font-semibold"
            : "text-muted-foreground"
        )}
      >
        {liveTime(t, item, locale)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">
          {liveTitle(t, item, locale)}
        </span>
        {(detail || note) && (
          <span className="text-muted-foreground block truncate text-xs">
            {[detail, note].filter(Boolean).join(" · ")}
          </span>
        )}
      </span>
      <StatusBadge tone={liveTone[item.state]} dot={item.state === "now"}>
        {t(`live.state.${item.state}`)}
      </StatusBadge>
      {linked && (
        <IconChevronRight
          className="text-muted-foreground size-4 shrink-0"
          aria-hidden
        />
      )}
    </>
  );
  const row = "flex min-h-12 items-center gap-3 px-4 py-2.5 text-sm sm:px-5";
  if (!linked) return <li className={row}>{body}</li>;
  return (
    <li>
      <Link
        to="/attendance/roll-calls/$key"
        params={{ key: item.key }}
        className={cn(
          row,
          "hover:bg-muted/50 focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
        )}
      >
        {body}
      </Link>
    </li>
  );
}
