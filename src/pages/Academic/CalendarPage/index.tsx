import { IconCalendarCog, IconCalendarShare, IconPlus } from "@tabler/icons-react";
import { useCallback } from "react";
import { calendarKeys, useCloseYear } from "@/api/hooks/useCalendar";
import { schoolKeys, useAcademicYears, useSchoolMutation } from "@/api/hooks/useSchool";
import { makeYearCurrent, type ApiAcademicYear } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { ConfirmDialog } from "@/pages/Academic/shared/ConfirmDialog";
import { CalendarFeedDialog } from "@/pages/Academic/shared/calendar/CalendarFeedDialog";
import { PublishDialog } from "@/pages/Academic/shared/calendar/PublishDialog";
import { useDialogState } from "@/pages/Academic/shared/useDialogState";
import { useDateSettings } from "@/hooks/useDateSettings";
import { DateDisplayDialog } from "./components/DateDisplayDialog";
import { RolloverDialog } from "./components/RolloverDialog";
import { YearFormDialog } from "./components/YearFormDialog";
import { YearsTable, type YearAction } from "./components/YearsTable";

type Dialog = { kind: "new" } | { kind: "dates" } | { kind: "feed" } | { kind: YearAction; year: ApiAcademicYear };

/** The year after the latest session, Jan–Dec (Bangladesh's school year). */
function nextYear(years: ApiAcademicYear[]) {
  const latest = years.reduce<number | null>((max, year) => {
    const end = Number(year.ends_on.slice(0, 4));
    return max === null || end > max ? end : max;
  }, null);
  const start = latest === null ? new Date().getFullYear() : latest + 1;
  return { name: String(start), starts_on: `${start}-01-01`, ends_on: `${start}-12-31` };
}

/**
 * Academic calendar · year list (docs/prd/dashboard/10-academic-calendar.md).
 * No Figma frame; production-adapted like Class routine.
 */
export default function CalendarPage() {
  const dateSettings = useDateSettings();
  const { can } = useAuth();
  const canManage = can("classes_subjects:manage");
  const years = useAcademicYears();
  const items = years.data?.items ?? [];
  const dialogs = useDialogState<Dialog>();
  const { openDialog } = dialogs;
  const onAction = useCallback(
    (kind: YearAction, year: ApiAcademicYear) => openDialog({ kind, year }),
    [openDialog]
  );

  const makeCurrent = useSchoolMutation({
    mutationFn: (year: ApiAcademicYear) => makeYearCurrent(year.id),
    invalidate: [schoolKeys.all, calendarKeys.all],
    success: (year) => `${year.name} is now the current session`,
  });
  const close = useCloseYear();
  const dialog = dialogs.dialog;

  return (
    <Page>
      <PageHeader
        title="Academic calendar"
        description="Plan sessions, holidays, closures and short days. Routines, My Today and Coming up follow the published calendar."
        actions={
          <>
            {can("calendar:read") && (
              <Button size="lg" variant="outline" onClick={() => openDialog({ kind: "feed" })}>
                <IconCalendarShare />
                Add to calendar app
              </Button>
            )}
            {can("institute_settings:manage") && (
              <Button size="lg" variant="outline" onClick={() => openDialog({ kind: "dates" })}>
                <IconCalendarCog />
                Date display
              </Button>
            )}
            {canManage && (
              <Button size="lg" onClick={() => openDialog({ kind: "new" })}>
                <IconPlus />
                New year
              </Button>
            )}
          </>
        }
      />

      <QueryState query={years} label="academic years" loadingClassName="h-64">
        <YearsTable years={items} canManage={canManage} onAction={onAction} />
      </QueryState>

      {dialog?.kind === "feed" && <CalendarFeedDialog key={dialogs.session} {...dialogs.shared} />}
      {dialog?.kind === "dates" && (
        <DateDisplayDialog key={dialogs.session} settings={dateSettings} {...dialogs.shared} />
      )}
      {dialog?.kind === "new" && (
        <YearFormDialog key={dialogs.session} suggestion={nextYear(items)} {...dialogs.shared} />
      )}
      {dialog?.kind === "edit" && (
        <YearFormDialog key={dialogs.session} year={dialog.year} {...dialogs.shared} />
      )}
      {dialog?.kind === "rollover" && (
        <RolloverDialog key={dialogs.session} year={dialog.year} {...dialogs.shared} />
      )}
      {dialog?.kind === "publish" && (
        <PublishDialog key={dialogs.session} year={dialog.year} {...dialogs.shared} />
      )}
      {dialog?.kind === "current" && (
        <ConfirmDialog
          {...dialogs.shared}
          title={`Make ${dialog.year.name} the current session?`}
          description="New sections, enrolments, routines and the dashboard use the current session."
          confirmLabel="Make current"
          onConfirm={() => makeCurrent.mutate(dialog.year)}
        />
      )}
      {dialog?.kind === "close" && (
        <ConfirmDialog
          {...dialogs.shared}
          title={`Close ${dialog.year.name}?`}
          description="Its calendar becomes read-only. Records stay as they are. This can't be undone here."
          confirmLabel="Close year"
          onConfirm={() => close.mutate(dialog.year.id)}
        />
      )}
    </Page>
  );
}
