import { useAttendanceToday } from "@/api/hooks/useAttendance";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { AttendanceAreaNav } from "@/components/Attendance/AttendanceArea";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { formatDateIn } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { getRouteApi } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { TodayCounts } from "./components/TodayCounts";
import {
  FallingBackList,
  LowAttendanceList,
  MissingLaterList,
  NotTakenList,
} from "./components/TodayLists";

const route = getRouteApi("/attendance/");

/** Admin › Attendance › Today (AT-A-03 to AT-A-06, AT-A-23): counts first, then the lists. */
export default function AttendanceTodayPage() {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const { date } = route.useSearch();
  const navigate = route.useNavigate();
  const overview = useAttendanceToday(date);
  const data = overview.data;
  const isToday = !!data && data.date === data.today;

  const pick = (value: string) =>
    navigate({
      search: value && value !== data?.today ? { date: value } : {},
      replace: true,
    });

  return (
    <Page>
      <AttendanceAreaNav />
      <PageHeader
        title={t("area.title")}
        description={
          data
            ? `${formatDateIn(data.date, "EEEE, d MMMM yyyy", locale)} · ${t("today.description")}`
            : t("today.description")
        }
        actions={
          <div className="flex items-end gap-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="attendance-date">{t("today.date")}</Label>
              <Input
                id="attendance-date"
                type="date"
                className="w-44"
                value={data?.date ?? date ?? ""}
                max={data?.today}
                onChange={(event) => pick(event.target.value)}
              />
            </div>
            {data && !isToday && (
              <Button variant="outline" onClick={() => pick(data.today)}>
                {t("today.backToToday")}
              </Button>
            )}
          </div>
        }
      />
      <QueryState
        query={overview}
        label={t("today.loadLabel")}
        loadingClassName="h-64"
      >
        {data && (
          <div className="flex flex-col gap-6">
            <TodayCounts counts={data.counts} />
            <div className="grid grid-cols-1 items-start gap-6 @5xl/main:grid-cols-2">
              <NotTakenList items={data.not_taken} canOpen={isToday} />
              <MissingLaterList items={data.missing_later} />
              <LowAttendanceList items={data.low_attendance} />
              <FallingBackList items={data.falling_back} />
            </div>
          </div>
        )}
      </QueryState>
    </Page>
  );
}
