import { Link } from "@tanstack/react-router";
import { IconChevronRight, IconClipboardCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useMyRollCallsToday } from "@/api/hooks/useAttendance";
import {
  rollCallStatusText,
  rollCallSubject,
  rollCallTitle,
  rollCallTone,
} from "@/components/Attendance/rollCall";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateIn } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";

/** Teacher › Attendance: today's roll calls (AT-T-01). */
export default function RollCallsPage() {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const today = useMyRollCallsToday();

  return (
    <Page>
      <PageHeader
        title={t("register.listTitle")}
        description={
          today.data
            ? `${formatDateIn(today.data.date, "EEEE, d MMMM", locale)} · ${t("register.listDescription")}`
            : t("register.listDescription")
        }
      />
      <QueryState
        query={today}
        label={t("register.loadList")}
        loadingClassName="h-40"
      >
        {today.data &&
          (today.data.items.length === 0 ? (
            <div className="bg-card flex flex-col items-center gap-3 rounded-xl border p-8 text-center">
              <IconClipboardCheck
                className="text-muted-foreground size-8"
                aria-hidden
              />
              <p className="font-medium">{t("register.empty")}</p>
              <p className="text-muted-foreground max-w-md text-sm">
                {t("register.emptyHint")}
              </p>
            </div>
          ) : (
            <ul className="bg-card divide-y rounded-xl border">
              {today.data.items.map((item) => (
                <li key={item.key}>
                  <Link
                    to="/attendance/roll-calls/$key"
                    params={{ key: item.key }}
                    className="hover:bg-muted/50 focus-visible:ring-ring/50 flex min-h-16 items-center gap-3 px-4 py-3 outline-none focus-visible:ring-[3px] sm:px-5"
                  >
                    <IconClipboardCheck
                      className="text-muted-foreground size-5 shrink-0"
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {rollCallTitle(t, item, locale)}
                      </span>
                      <span className="text-muted-foreground block text-sm">
                        {[
                          rollCallSubject(item, locale),
                          rollCallStatusText(t, item, locale),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <StatusBadge
                      tone={rollCallTone[item.status]}
                      dot
                      className="hidden sm:inline-flex"
                    >
                      {item.status === "not_taken"
                        ? t("register.take")
                        : t(`register.status.${item.status}`)}
                    </StatusBadge>
                    <IconChevronRight
                      className="text-muted-foreground size-4 shrink-0"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ))}
      </QueryState>
    </Page>
  );
}
