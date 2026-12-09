import { routineKeys } from "@/api/hooks/useRoutine";
import { useSchoolMutation } from "@/api/hooks/useSchool";
import { isApiError } from "@/api/services/identityService";
import {
  clearSectionRoutine,
  putSectionRoutine,
  type ApiBellSchedule,
  type ApiClash,
  type ApiSectionRoutine,
} from "@/api/services/routineService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { ClashNotes } from "./ClashNotes";

type RoutineSettingsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: ApiSectionRoutine;
  schedules: ApiBellSchedule[];
};

/** Switch a routine to other bell times, set its footnote, or clear it. */
export function RoutineSettingsDialog({
  open,
  onOpenChange,
  data,
  schedules,
}: RoutineSettingsDialogProps) {
  const routine = data.routine!;
  const [scheduleId, setScheduleId] = useState(routine.bell_schedule_id);
  const [note, setNote] = useState(routine.note ?? "");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clashes, setClashes] = useState<ApiClash[]>([]);

  const save = useSchoolMutation({
    mutationFn: () =>
      putSectionRoutine(data.section.id, { bell_schedule_id: scheduleId, note: note.trim() || null }),
    invalidate: [routineKeys.all],
    success: () => "Routine settings saved",
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      if (isApiError(err) && Array.isArray(err.details.clashes))
        setClashes(err.details.clashes as ApiClash[]);
    },
  });

  const clear = useSchoolMutation({
    mutationFn: () => clearSectionRoutine(data.section.id),
    invalidate: [routineKeys.all],
    success: () => `Routine of ${data.section.label} cleared`,
    onSuccess: () => onOpenChange(false),
  });

  const switching = scheduleId !== routine.bell_schedule_id;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Routine settings"
      description={data.section.label}
      onSubmit={(event) => {
        event.preventDefault();
        setClashes([]);
        save.mutate();
      }}
      footer={
        <>
          {confirmClear ? (
            <div className="mr-auto flex flex-wrap items-center gap-2">
              <span className="text-sm">Remove all {data.entries.length} classes?</span>
              <Button
                type="button"
                variant="destructive"
                disabled={clear.isPending}
                onClick={() => clear.mutate()}
              >
                Yes, clear
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirmClear(false)}>
                Keep
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="text-destructive hover:text-destructive mr-auto"
              onClick={() => setConfirmClear(true)}
            >
              <IconTrash />
              Clear routine
            </Button>
          )}
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={save.isPending}>
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        <div className="grid gap-1.5">
          <Label htmlFor="routine-schedule" className="font-semibold">
            Bell times
          </Label>
          <Select value={scheduleId} onValueChange={setScheduleId}>
            <SelectTrigger id="routine-schedule" className="w-full data-[size=default]:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {schedules.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {switching && (
            <p className="text-muted-foreground text-xs">
              Each class keeps its day and its place in the order (the 3rd period stays the 3rd).
              If that would clash with another class, nothing changes.
            </p>
          )}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="routine-note" className="font-semibold">
            Footnote on the routine
          </Label>
          <Input
            id="routine-note"
            value={note}
            maxLength={200}
            placeholder="e.g. Thursday: school ends after the 4th period"
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        {clashes.length > 0 && <ClashNotes clashes={clashes} />}
      </div>
    </DialogShell>
  );
}
