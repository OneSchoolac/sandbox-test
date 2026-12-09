import { routineKeys } from "@/api/hooks/useRoutine";
import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  copyRoutine,
  putSectionRoutine,
  type ApiBellSchedule,
  type ApiRoutineOverview,
  type ApiSectionRoutine,
} from "@/api/services/routineService";
import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { IconBell, IconCopy, IconFilePlus } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { Paper, PaperHeader } from "./Paper";

type StartRoutineProps = {
  school: string;
  data: ApiSectionRoutine;
  schedules: ApiBellSchedule[];
  overview: ApiRoutineOverview["items"];
  canManage: boolean;
  onNewSchedule: () => void;
};

/** A blank sheet: start from bell times, or copy another class's routine. */
export function StartRoutine({
  school,
  data,
  schedules,
  overview,
  canManage,
  onNewSchedule,
}: StartRoutineProps) {
  const { section } = data;
  const [pickedSchedule, setScheduleId] = useState("");
  const scheduleId = pickedSchedule || schedules[0]?.id || "";
  const sources = overview.filter(
    (item) => item.class_section_id !== section.id && (item.routine?.entry_count ?? 0) > 0
  );
  const [pickedSource, setSourceId] = useState("");
  const sourceId = pickedSource || sources[0]?.class_section_id || "";
  const [withTeachers, setWithTeachers] = useState(false);

  const start = useSchoolMutation({
    mutationFn: () => putSectionRoutine(section.id, { bell_schedule_id: scheduleId, note: null }),
    invalidate: [routineKeys.all],
    success: () => `Routine started for ${section.label}. Click any box to add a class.`,
  });

  const copy = useSchoolMutation({
    mutationFn: () =>
      copyRoutine(section.id, {
        from_class_section_id: sourceId,
        include_teachers: withTeachers,
        include_rooms: false,
      }),
    invalidate: [routineKeys.all],
    success: ({ report }) => `Copied ${report.copied} classes into ${section.label}`,
    onSuccess: ({ report }) => {
      const notes = [
        report.teachers_left_blank &&
          `${report.teachers_left_blank} teacher${report.teachers_left_blank === 1 ? " was" : "s were"} busy and left blank`,
        report.skipped && `${report.skipped} class${report.skipped === 1 ? "" : "es"} didn’t fit these bell times`,
      ].filter(Boolean);
      if (notes.length) toast.warning(`${notes.join("; ")}.`);
    },
  });

  return (
    <Paper>
      <PaperHeader
        school={school}
        title="Class Routine"
        lines={[
          { label: "Class", value: section.label },
          ...(section.academic_year
            ? [{ label: "Academic year", value: section.academic_year.name }]
            : []),
        ]}
      />
      <div className="mx-auto grid max-w-3xl gap-6 px-6 py-10 font-sans">
        {!canManage ? (
          <p className="text-paper-muted text-center font-serif text-lg italic">
            The routine for {section.label} hasn’t been published yet.
          </p>
        ) : schedules.length === 0 ? (
          <div className="grid justify-items-center gap-3 text-center">
            <IconBell className="text-paper-muted size-8" aria-hidden />
            <p className="font-serif text-lg">First, set the school’s bell times.</p>
            <p className="text-paper-muted max-w-md text-sm">
              Bell times are the periods and breaks of a school day. Make one for each shift; every
              class uses one of them.
            </p>
            <Button className="dark:bg-ring" onClick={onNewSchedule}>
              <IconBell />
              Set up bell times
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <section className="bg-background/60 grid content-start gap-3 rounded-lg border p-5">
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <IconFilePlus className="size-5" aria-hidden />
                Start a blank routine
              </h3>
              <div className="grid gap-1.5">
                <Label htmlFor="start-schedule">Bell times</Label>
                <Select value={scheduleId} onValueChange={setScheduleId}>
                  <SelectTrigger id="start-schedule" className="w-full">
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {schedules.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button className="dark:bg-ring" disabled={!scheduleId || start.isPending} onClick={() => start.mutate()}>
                  Start routine
                </Button>
                <Button variant="ghost" onClick={onNewSchedule}>
                  New bell times
                </Button>
              </div>
            </section>
            <section className="bg-background/60 grid content-start gap-3 rounded-lg border p-5">
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <IconCopy className="size-5" aria-hidden />
                Copy another class
              </h3>
              {sources.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No other class has a routine yet this year.
                </p>
              ) : (
                <>
                  <div className="grid gap-1.5">
                    <Label htmlFor="copy-source">Copy from</Label>
                    <Select value={sourceId} onValueChange={setSourceId}>
                      <SelectTrigger id="copy-source" className="w-full">
                        <SelectValue placeholder="Choose" />
                      </SelectTrigger>
                      <SelectContent>
                        {sources.map((item) => (
                          <SelectItem key={item.class_section_id} value={item.class_section_id}>
                            {item.label} · {item.routine!.entry_count} classes
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <CheckboxField
                    checked={withTeachers}
                    onCheckedChange={setWithTeachers}
                    label="Keep the teachers"
                    description="Teachers who are busy at that time are left blank for you to fill."
                  />
                  <Button
                    className="dark:bg-ring justify-self-start"
                    disabled={!sourceId || copy.isPending}
                    onClick={() => copy.mutate()}
                  >
                    Copy routine
                  </Button>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </Paper>
  );
}
