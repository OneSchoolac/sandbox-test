import {
  IconCalendarCheck,
  IconDownload,
  IconPlus,
  IconPrinter,
} from "@tabler/icons-react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useCalendarDays, useCalendarEntries, useTerms } from "@/api/hooks/useCalendar";
import { useAcademicYears } from "@/api/hooks/useSchool";
import type {
  ApiCalendarEntry,
  ApiRevision,
} from "@/api/services/calendarService";
import Breadcrumb from "@/components/common/BreadCrumb";
import BreadcrumbItem from "@/components/common/BreadCrumb/BreadcrumbItem";
import BreadcrumbLink from "@/components/common/BreadCrumb/BreadCrumbLink";
import BreadcrumbList from "@/components/common/BreadCrumb/BreadcrumbList";
import BreadcrumbPage from "@/components/common/BreadCrumb/BreadcrumbPage";
import BreadcrumbSeparator from "@/components/common/BreadCrumb/BreadcrumbSeparator";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { PublishDialog } from "@/pages/Academic/shared/calendar/PublishDialog";
import { HistoryCard } from "./components/HistoryCard";
import { ImportTemplateDialog } from "./components/ImportTemplateDialog";
import { NoticeDialog } from "./components/NoticeDialog";
import { PrintSheet } from "./components/PrintSheet";
import { TermsCard } from "./components/TermsCard";
import { TermsDialog } from "./components/TermsDialog";
import { termOf } from "@/pages/Academic/shared/calendar/terms";
import {
  formatRange,
  yearStatusMeta,
} from "@/pages/Academic/shared/calendar/utils";
import { useDialogState } from "@/pages/Academic/shared/useDialogState";
import { useDateSettings } from "@/hooks/useDateSettings";
import { AudienceSelect } from "./components/AudienceSelect";
import { DayPanel } from "./components/DayPanel";
import { EntryList } from "./components/EntryList";
import { EntrySheet } from "./components/EntrySheet";
import { GridLegend, YearGrid } from "./components/YearGrid";
import { audienceParams } from "./utils";

const route = getRouteApi("/calendar/$yearId");

type Dialog =
  | { kind: "publish" }
  | { kind: "import" }
  | { kind: "notice"; revision: ApiRevision }
  | { kind: "terms" }
  | { kind: "entry"; entry?: ApiCalendarEntry; date?: string };

/**
 * One session's calendar (docs/prd/dashboard/10-academic-calendar.md §Screens 2).
 * Draft entries are previewed here only; everyone else sees the published calendar.
 */
export default function CalendarYearPage() {
  useDateSettings();
  const { yearId } = route.useParams();
  const { can, me } = useAuth();
  const years = useAcademicYears();
  const year = years.data?.items.find((item) => item.id === yearId);
  const canEdit = can("classes_subjects:manage") && year?.status !== "closed";
  const entries = useCalendarEntries(year?.id);
  const terms = useTerms(year?.id);
  const termList = terms.data?.items ?? [];
  const dialogs = useDialogState<Dialog>();
  const [audience, setAudience] = useState("all");
  const [selected, setSelected] = useState<string>();
  const days = useCalendarDays(
    year && {
      from: year.starts_on,
      to: year.ends_on,
      ...audienceParams(audience),
      // Drafts are previewed by the Admin only; the server ignores it for others.
      ...(year.status === "draft" ? { preview_year_id: year.id } : {}),
    }
  );

  const lookup = useMemo(() => {
    const byDate = new Map((days.data?.days ?? []).map((d) => [d.date, d]));
    const byId = new Map((entries.data?.items ?? []).map((e) => [e.id, e]));
    for (const e of days.data?.entries ?? [])
      if (!byId.has(e.id)) byId.set(e.id, e);
    return { byDate, byId };
  }, [days.data, entries.data]);

  const counts = useMemo(() => {
    const list = days.data?.days.filter((d) => d.in_year) ?? [];
    return {
      school: list.filter((d) => d.is_school_day).length,
      closed: list.filter((d) => !d.weekend && !d.is_school_day).length,
      tentative: (entries.data?.items ?? []).filter((e) => e.is_tentative)
        .length,
    };
  }, [days.data, entries.data]);

  const editEntry = canEdit
    ? (entry: ApiCalendarEntry) => dialogs.openDialog({ kind: "entry", entry })
    : undefined;
  const addEntry = canEdit
    ? (date?: string) => dialogs.openDialog({ kind: "entry", date })
    : undefined;

  const selectedDay = selected ? lookup.byDate.get(selected) : undefined;
  const selectedEntries = (selectedDay?.entry_ids ?? [])
    .map((id) => lookup.byId.get(id))
    .filter((e) => !!e);
  const selectedExams = (days.data?.exams ?? []).filter(
    (x) => !!selected && x.starts_on <= selected && selected <= x.ends_on
  );

  if (years.isSuccess && !year) {
    return (
      <Page className="items-center justify-center text-center">
        <h1 className="text-xl font-bold">Academic year not found</h1>
        <p className="text-muted-foreground text-sm">
          It may have been removed, or the link is wrong.
        </p>
        <Button asChild variant="outline">
          <Link to="/calendar">Back to the calendar</Link>
        </Button>
      </Page>
    );
  }

  return (
    <Page>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/calendar">Academic calendar</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold">
              {year?.name ?? "Year"}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <QueryState
        query={years}
        label="this academic year"
        loadingClassName="h-96"
      >
        {year && (
          <>
            <PageHeader
              title={
                <span className="flex flex-wrap items-center gap-3">
                  {year.name}
                  <StatusBadge tone={yearStatusMeta[year.status].tone}>
                    {yearStatusMeta[year.status].label}
                    {year.revision !== null && ` · r${year.revision}`}
                  </StatusBadge>
                </span>
              }
              description={`${formatRange(year.starts_on, year.ends_on)} · ${year.school_days} school days`}
              actions={
                <>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => window.print()}
                  >
                    <IconPrinter />
                    Print
                  </Button>
                  {canEdit && (
                    <>
                      <Button
                        size="lg"
                        variant="outline"
                        onClick={() => addEntry?.()}
                      >
                        <IconPlus />
                        Add entry
                      </Button>
                      <Button
                        size="lg"
                        variant="outline"
                        onClick={() => dialogs.openDialog({ kind: "import" })}
                      >
                        <IconDownload />
                        Import govt list
                      </Button>
                      {year.status === "draft" && (
                        <Button
                          size="lg"
                          onClick={() =>
                            dialogs.openDialog({ kind: "publish" })
                          }
                        >
                          <IconCalendarCheck />
                          Publish
                        </Button>
                      )}
                    </>
                  )}
                </>
              }
            />
            <Card className="gap-4 p-4 shadow-xs md:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <AudienceSelect value={audience} onValueChange={setAudience} />
                <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  {[
                    ["School days", counts.school],
                    ["Closed weekdays", counts.closed],
                    ["Tentative", counts.tentative],
                  ].map(([label, value]) => (
                    <div key={label} className="flex gap-1.5">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="font-semibold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <GridLegend />
            </Card>

            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-4">
              <Card className="p-4 shadow-xs md:p-6 xl:col-span-3">
                <QueryState
                  query={days}
                  label="the calendar"
                  loadingClassName="h-96"
                >
                  <YearGrid
                    startsOn={year.starts_on}
                    endsOn={year.ends_on}
                    days={lookup.byDate}
                    entries={lookup.byId}
                    exams={days.data?.exams ?? []}
                    selected={selected}
                    onSelect={setSelected}
                  />
                </QueryState>
              </Card>
              <div className="xl:sticky xl:top-20">
                <DayPanel
                  day={selectedDay}
                  entries={selectedEntries}
                  exams={selectedExams}
                  onEdit={editEntry}
                  onAdd={addEntry}
                  term={termOf(termList, selected)?.name}
                />
              </div>
            </div>

            <TermsCard
              terms={termList}
              onEdit={canEdit ? () => dialogs.openDialog({ kind: "terms" }) : undefined}
            />
            <Card className="gap-0 px-6 py-4 shadow-xs">
              <h2 className="text-lg font-semibold">All entries</h2>
              <QueryState query={entries} label="calendar entries">
                <EntryList
                  entries={entries.data?.items ?? []}
                  onEdit={editEntry}
                  empty="No holidays or events yet."
                />
              </QueryState>
            </Card>
            <PrintSheet
              school={me?.institute?.name ?? ""}
              year={year}
              audienceLabel={
                audience === "all"
                  ? "All students"
                  : audience === "staff"
                    ? "Staff"
                    : "One class or shift"
              }
              days={lookup.byDate}
              entries={lookup.byId}
              list={entries.data?.items ?? []}
              exams={days.data?.exams ?? []}
              terms={termList}
            />
            {year.status !== "draft" && (
              <HistoryCard
                yearId={year.id}
                onNotice={
                  can("classes_subjects:manage") && can("notices:publish")
                    ? (revision) =>
                        dialogs.openDialog({ kind: "notice", revision })
                    : undefined
                }
              />
            )}
            {dialogs.dialog?.kind === "terms" && (
              <TermsDialog key={dialogs.session} year={year} terms={termList} {...dialogs.shared} />
            )}
            {dialogs.dialog?.kind === "notice" && (
              <NoticeDialog
                key={dialogs.session}
                yearId={year.id}
                revision={dialogs.dialog.revision}
                {...dialogs.shared}
              />
            )}
            {dialogs.dialog?.kind === "entry" && (
              <EntrySheet
                key={dialogs.session}
                year={year}
                entry={dialogs.dialog.entry}
                date={dialogs.dialog.date}
                exams={days.data?.exams ?? []}
                {...dialogs.shared}
              />
            )}
            {dialogs.dialog?.kind === "import" && (
              <ImportTemplateDialog
                key={dialogs.session}
                year={year}
                {...dialogs.shared}
              />
            )}
            {dialogs.dialog?.kind === "publish" && (
              <PublishDialog
                key={dialogs.session}
                year={year}
                {...dialogs.shared}
              />
            )}
          </>
        )}
      </QueryState>
    </Page>
  );
}
