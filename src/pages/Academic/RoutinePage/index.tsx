import { useBellSchedules, useRooms, useRoutineOverview, useSectionRoutine, useWeek, routineKeys } from "@/api/hooks/useRoutine";
import { useSchoolMutation, useTeachers } from "@/api/hooks/useSchool";
import { publishRoutine, type ApiBellSchedule, type ApiRoutineOverview } from "@/api/services/routineService";
import { FilterTabs } from "@/components/FilterTabs";
import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuLabel from "@/components/common/DropdownMenu/DropdownMenuLabel";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectGroup } from "@/components/common/Select/SelectGroup";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectLabel } from "@/components/common/Select/SelectLabel";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import type { ApiRoutineEntry } from "@/api/services/routineService";
import {
  IconAdjustments,
  IconBell,
  IconChevronDown,
  IconDoor,
  IconPlus,
  IconPrinter,
  IconSettings,
} from "@tabler/icons-react";
import { getRouteApi } from "@tanstack/react-router";
import { useMemo } from "react";
import { useDialogState } from "../shared/useDialogState";
import { BellScheduleDialog } from "./components/BellScheduleDialog";
import { CoverBoard } from "./components/CoverBoard";
import { CoverDialog } from "./components/CoverDialog";
import { EntryDialog, type EntryTarget } from "./components/EntryDialog";
import { RoomsDialog } from "./components/RoomsDialog";
import { RoutineSettingsDialog } from "./components/RoutineSettingsDialog";
import { RoutineSheet } from "./components/RoutineSheet";
import { RepeatDialog } from "./components/RepeatDialog";
import { RulesDialog } from "./components/RulesDialog";
import { StartRoutine } from "./components/StartRoutine";
import { WeekSheet } from "./components/WeekSheet";
import type { RoutineView } from "./type";
import { isoDate } from "./utils";

const route = getRouteApi("/routines/");

type Dialog =
  | { kind: "entry"; target: EntryTarget }
  | { kind: "schedule"; schedule?: ApiBellSchedule }
  | { kind: "rooms" }
  | { kind: "settings" }
  | { kind: "rules" }
  | { kind: "repeat"; entry: ApiRoutineEntry }
  | { kind: "cover"; entry: ApiRoutineEntry; onDate: string };

/**
 * Class routine (docs/prd/dashboard/09-class-routine.md): every section's
 * week on a printed-looking sheet. Admin edits (drag classes to move them)
 * and arranges cover for a date; staff and teachers read published routines;
 * teachers also get their own week; students and guardians see their class.
 */
export default function RoutinePage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { me, can } = useAuth();
  const canManage = can("classes_subjects:manage");
  const canSeeTeachers = can("teachers:read");
  // Bell times and rooms are school data; students and guardians see only routines.
  const canReadSchool = can("classes_subjects:read");
  const isTeacher = me?.role === "teacher";
  const view: RoutineView = search.view ?? (isTeacher ? "mine" : "class");
  const school = me?.institute?.name ?? "";
  const dialogs = useDialogState<Dialog>();

  const overview = useRoutineOverview();
  const schedules = useBellSchedules(canReadSchool);
  const rooms = useRooms(canReadSchool);
  const teachers = useTeachers({ page_size: 100 }, canSeeTeachers);
  const items = useMemo(() => overview.data?.items ?? [], [overview.data]);

  const sectionId = view === "class" ? (search.id ?? items[0]?.class_section_id) : undefined;
  const section = useSectionRoutine(sectionId);
  const weekKind = view === "mine" ? "me" : view === "teacher" ? "teacher" : "room";
  const week = useWeek(weekKind, view === "teacher" || view === "room" ? search.id : undefined);
  const coverDate = search.date ?? isoDate(new Date());
  const level = items.find((item) => item.class_section_id === sectionId);

  const go = (next: RoutineView, id?: string) =>
    navigate({ search: { view: next, id }, replace: true });

  const published = items.filter((item) => item.routine?.status === "published").length;
  const viewTabs = [
    ...(isTeacher ? [{ value: "mine" as const, label: "My week" }] : []),
    { value: "class" as const, label: "Classes" },
    ...(canSeeTeachers ? [{ value: "teacher" as const, label: "Teachers" }] : []),
    ...((rooms.data?.items.length ?? 0) > 0 ? [{ value: "room" as const, label: "Rooms" }] : []),
    ...(canManage ? [{ value: "cover" as const, label: "Cover" }] : []),
  ];

  const togglePublish = useSchoolMutation({
    mutationFn: (publish: boolean) => publishRoutine(sectionId!, publish),
    invalidate: [routineKeys.all],
    success: (data) =>
      data.routine?.status === "published"
        ? `${data.section.label}’s routine is published. Teachers, students and guardians can see it now.`
        : `${data.section.label}’s routine is back to draft`,
  });

  const data = section.data;
  const routine = data?.routine;

  return (
    <Page>
      <PageHeader
        title="Class routine"
        description={
          view === "cover"
            ? "A teacher is away? Pick the day, then a free teacher for each class, or cancel it."
            : canManage
              ? "Click a box to add a class. Drag to move, Option-drag to copy. Clashes are caught before you let go."
              : "The weekly routine, as printed for the notice board."
        }
        actions={
          <>
            {canManage && (
              <>
                <Button
                  variant="outline"
                  size="lg"
                  className="px-4"
                  onClick={() => dialogs.openDialog({ kind: "rules" })}
                >
                  <IconAdjustments />
                  Rules
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="px-4"
                  onClick={() => dialogs.openDialog({ kind: "rooms" })}
                >
                  <IconDoor />
                  Rooms
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="lg" className="px-4">
                      <IconBell />
                      Bell times
                      <IconChevronDown />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-56">
                    {(schedules.data?.items.length ?? 0) > 0 && (
                      <>
                        <DropdownMenuLabel>Edit</DropdownMenuLabel>
                        {schedules.data!.items.map((schedule) => (
                          <DropdownMenuItem
                            key={schedule.id}
                            onSelect={() => dialogs.openDialog({ kind: "schedule", schedule })}
                          >
                            {schedule.name}
                            <span className="text-muted-foreground ml-auto text-xs">
                              {schedule.routine_count} in use
                            </span>
                          </DropdownMenuItem>
                        ))}
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem onSelect={() => dialogs.openDialog({ kind: "schedule" })}>
                      <IconPlus />
                      New bell times
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
            <Button variant="outline" size="lg" className="px-4" onClick={() => window.print()}>
              <IconPrinter />
              Print
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between print:hidden">
        {viewTabs.length > 1 && (
          <FilterTabs value={view} onValueChange={(next) => go(next)} items={viewTabs} />
        )}
        {view === "class" && (
          <SectionPicker items={items} value={sectionId} onChange={(id) => go("class", id)} />
        )}
        {view === "teacher" && (
          <PlainPicker
            label="Teacher"
            value={search.id}
            onChange={(id) => go("teacher", id)}
            options={(teachers.data?.items ?? [])
              .filter((t) => t.employment_status !== "former")
              .map((t) => ({ value: t.id, label: t.name }))}
          />
        )}
        {view === "room" && (
          <PlainPicker
            label="Room"
            value={search.id}
            onChange={(id) => go("room", id)}
            options={(rooms.data?.items ?? []).map((r) => ({ value: r.id, label: r.name }))}
          />
        )}
      </div>

      {view === "class" && (
        <QueryState query={overview} label="classes" loadingClassName="h-96">
          {items.length === 0 ? (
            <p className="text-muted-foreground rounded-xl border p-10 text-center">
              {overview.data?.academic_year
                ? "No classes this year yet. Add them in Classes & Subjects."
                : "Set up the academic year and classes in Classes & Subjects first."}
            </p>
          ) : (
            <div className="grid gap-3">
              {canManage && (
                <p className="text-muted-foreground text-sm print:hidden">
                  {published} of {items.length} classes have a published routine
                  {overview.data?.academic_year ? ` for ${overview.data.academic_year.name}` : ""}.
                </p>
              )}
              <QueryState query={section} label="the routine" loadingClassName="h-[32rem]">
                {data && routine && data.schedule ? (
                  <div className="grid gap-3">
                    {canManage && (
                      <div className="flex flex-wrap items-center gap-2 print:hidden">
                        <StatusBadge tone={routine.status === "published" ? "success" : "warning"}>
                          {routine.status === "published" ? "Published" : "Draft"}
                        </StatusBadge>
                        <span className="text-muted-foreground text-sm">
                          {data.entries.length} {data.entries.length === 1 ? "class" : "classes"} a week
                          {routine.status === "draft" && " · only admins can see it"}
                        </span>
                        <div className="ml-auto flex flex-wrap gap-2">
                          <Button
                            variant="ghost"
                            onClick={() => dialogs.openDialog({ kind: "settings" })}
                          >
                            <IconSettings />
                            Settings
                          </Button>
                          <Button
                            variant={routine.status === "published" ? "outline" : "default"}
                            className="dark:bg-ring"
                            disabled={togglePublish.isPending}
                            onClick={() => togglePublish.mutate(routine.status !== "published")}
                          >
                            {routine.status === "published" ? "Back to draft" : "Publish"}
                          </Button>
                        </div>
                      </div>
                    )}
                    <RoutineSheet
                      school={school}
                      data={data}
                      editable={canManage}
                      onAdd={(weekday, periodId) =>
                        dialogs.openDialog({
                          kind: "entry",
                          target: { mode: "add", weekday, periodId },
                        })
                      }
                      onOpen={(entry) =>
                        dialogs.openDialog({ kind: "entry", target: { mode: "edit", entry } })
                      }
                    />
                  </div>
                ) : data ? (
                  <StartRoutine
                    school={school}
                    data={data}
                    schedules={schedules.data?.items ?? []}
                    overview={items}
                    canManage={canManage}
                    onNewSchedule={() => dialogs.openDialog({ kind: "schedule" })}
                  />
                ) : null}
              </QueryState>
            </div>
          )}
        </QueryState>
      )}

      {view === "cover" && canManage && (
        <CoverBoard
          school={school}
          onDate={coverDate}
          onDateChange={(date) => navigate({ search: { view: "cover", date }, replace: true })}
          onArrange={(entry) => dialogs.openDialog({ kind: "cover", entry, onDate: coverDate })}
        />
      )}

      {view !== "class" &&
        view !== "cover" &&
        (view !== "mine" && !search.id ? (
          <p className="text-muted-foreground rounded-xl border p-10 text-center">
            Pick a {view === "teacher" ? "teacher" : "room"} to see their week.
          </p>
        ) : (
          <QueryState query={week} label="the week" loadingClassName="h-[28rem]">
            {week.data && <WeekSheet school={school} week={week.data} />}
          </QueryState>
        ))}

      {dialogs.dialog?.kind === "entry" && data?.schedule && (
        <EntryDialog
          key={dialogs.session}
          {...dialogs.shared}
          data={data}
          overview={items}
          target={dialogs.dialog.target}
          onRepeat={(entry) => dialogs.openDialog({ kind: "repeat", entry })}
        />
      )}
      {dialogs.dialog?.kind === "schedule" && (
        <BellScheduleDialog
          key={dialogs.session}
          {...dialogs.shared}
          schedule={dialogs.dialog.schedule}
          defaultWeekdays={schedules.data?.default_weekdays ?? [5, 6, 0, 1, 2, 3]}
        />
      )}
      {dialogs.dialog?.kind === "rooms" && (
        <RoomsDialog
          key={dialogs.session}
          {...dialogs.shared}
          onShowWeek={(room) => {
            dialogs.shared.onOpenChange(false);
            go("room", room.id);
          }}
        />
      )}
      {dialogs.dialog?.kind === "repeat" && data?.schedule && (
        <RepeatDialog key={dialogs.session} {...dialogs.shared} data={data} entry={dialogs.dialog.entry} />
      )}
      {dialogs.dialog?.kind === "rules" && (
        <RulesDialog
          key={dialogs.session}
          {...dialogs.shared}
          level={view === "class" && level ? { id: level.class_level_id, name: level.class_level_name } : null}
          subjects={view === "class" ? (data?.subjects ?? []) : []}
        />
      )}
      {dialogs.dialog?.kind === "cover" && (
        <CoverDialog
          key={dialogs.session}
          {...dialogs.shared}
          entry={dialogs.dialog.entry}
          onDate={dialogs.dialog.onDate}
        />
      )}
      {dialogs.dialog?.kind === "settings" && data?.routine && (
        <RoutineSettingsDialog
          key={dialogs.session}
          {...dialogs.shared}
          data={data}
          schedules={schedules.data?.items ?? []}
        />
      )}
    </Page>
  );
}

const statusLabel = (item: ApiRoutineOverview["items"][number]) =>
  !item.routine ? "No routine" : item.routine.status === "published" ? "Published" : "Draft";

/** Sections grouped by class, each with its routine status. */
function SectionPicker({
  items,
  value,
  onChange,
}: {
  items: ApiRoutineOverview["items"];
  value?: string;
  onChange: (id: string) => void;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; items: typeof items }>();
    for (const item of items) {
      const group = map.get(item.class_level_id) ?? { name: item.class_level_name, items: [] };
      group.items.push(item);
      map.set(item.class_level_id, group);
    }
    return [...map.values()];
  }, [items]);
  if (!items.length) return null;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label="Class" className="w-full lg:w-72 data-[size=default]:h-10">
        <SelectValue placeholder="Choose a class" />
      </SelectTrigger>
      <SelectContent>
        {groups.map((group) => (
          <SelectGroup key={group.name}>
            <SelectLabel>{group.name}</SelectLabel>
            {group.items.map((item) => (
              <SelectItem key={item.class_section_id} value={item.class_section_id}>
                <span className="flex items-baseline gap-2">
                  {item.label}
                  <span className="text-muted-foreground text-xs">{statusLabel(item)}</span>
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

function PlainPicker({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value?: string;
  onChange: (id: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full lg:w-72 data-[size=default]:h-10">
        <SelectValue placeholder={`Choose a ${label.toLowerCase()}`} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
