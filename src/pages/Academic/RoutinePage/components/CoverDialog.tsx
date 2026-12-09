import { routineKeys, useCoverOptions } from "@/api/hooks/useRoutine";
import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  deleteSubstitution,
  putSubstitution,
  type ApiRoutineEntry,
} from "@/api/services/routineService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import RadioGroup from "@/components/common/RadioGroup";
import RadioGroupItem from "@/components/common/RadioGroup/RadioGroupItem";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { cn } from "@/lib/utils";
import { IconTrash } from "@tabler/icons-react";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { toast } from "react-toastify";
import { entryWhat, span } from "../utils";

type CoverDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: ApiRoutineEntry;
  /** "YYYY-MM-DD" */
  onDate: string;
};

const CANCEL = "cancel";

/**
 * Cover one class on one date: pick a free teacher, or cancel the class.
 * Busy teachers are listed but can't be picked, with what they're teaching.
 */
export function CoverDialog({
  open,
  onOpenChange,
  entry,
  onDate,
}: CoverDialogProps) {
  const options = useCoverOptions(entry.id, onDate);
  const current = options.data?.current;
  const [choice, setChoice] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // Until the user picks, show what is already arranged.
  const picked =
    choice ??
    (current
      ? current.is_cancelled
        ? CANCEL
        : (current.substitute?.id ?? null)
      : null);
  const noteValue = note ?? current?.note ?? "";
  const limit = options.data?.teacher_daily_limit ?? 6;
  const day = format(parseISO(onDate), "EEEE d MMM");

  const save = useSchoolMutation({
    mutationFn: () =>
      putSubstitution(entry.id, onDate, {
        is_cancelled: picked === CANCEL,
        substitute_teacher_profile_id: picked === CANCEL ? null : picked,
        note: noteValue.trim() || null,
      }),
    invalidate: [routineKeys.all],
    success: (out) =>
      out.substitution.is_cancelled
        ? `${entryWhat(entry)} is cancelled on ${day}`
        : `${out.substitution.substitute?.name} covers ${entryWhat(entry)} on ${day}`,
    onSuccess: (out) => {
      for (const warning of out.warnings) toast.warning(warning.message);
      onOpenChange(false);
    },
  });
  const remove = useSchoolMutation({
    mutationFn: () => deleteSubstitution(entry.id, onDate),
    invalidate: [routineKeys.all],
    success: () => `${entryWhat(entry)} on ${day} is back to normal`,
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={`Cover ${entryWhat(entry)} · ${entry.section_label}`}
      description={`${day}, ${entry.period_label} (${span(entry.starts_at, entry.ends_at)}). Usually ${
        entry.teacher?.name ?? "no teacher"
      }.`}
      onSubmit={(event) => {
        event.preventDefault();
        if (picked) save.mutate();
      }}
      footer={
        <>
          {current && (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="text-destructive hover:text-destructive mr-auto"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              <IconTrash />
              Back to normal
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="lg"
            className="dark:bg-ring"
            disabled={!picked || save.isPending}
          >
            {save.isPending
              ? "Saving…"
              : picked === CANCEL
                ? "Cancel the class"
                : "Save cover"}
          </Button>
        </>
      }
    >
      <QueryState query={options} label="teachers" loadingClassName="h-64">
        {options.data && (
          <div className="grid gap-5">
            <RadioGroup
              value={picked ?? ""}
              onValueChange={setChoice}
              className="grid gap-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  Who teaches it that day?
                </p>
                <Input
                  aria-label="Find a teacher"
                  placeholder="Find a teacher"
                  className="h-8 w-48"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <p className="text-muted-foreground text-xs">
                Free teachers come first, those with the fewest classes that day
                at the top.
              </p>
              {options.data.teachers
                .filter((teacher) =>
                  teacher.name
                    .toLowerCase()
                    .includes(query.trim().toLowerCase()),
                )
                .map((teacher) => {
                  const busy = !!teacher.busy_with;
                  const over = teacher.classes_that_day + 1 > limit;
                  const id = `cover-${teacher.id}`;
                  return (
                    <Label
                      key={teacher.id}
                      htmlFor={id}
                      className={cn(
                        "hover:bg-muted/50 flex items-center gap-3 rounded-md border px-3 py-2 font-normal",
                        busy &&
                          "cursor-not-allowed opacity-60 hover:bg-transparent",
                        picked === teacher.id && "border-ring bg-muted/40",
                      )}
                    >
                      <RadioGroupItem
                        id={id}
                        value={teacher.id}
                        disabled={busy}
                      />
                      <span className="font-medium">{teacher.name}</span>
                      <span
                        className={cn(
                          "ml-auto text-right text-xs",
                          busy || over
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {busy
                          ? `Busy · ${teacher.covering ? "covering " : ""}${teacher.busy_with}`
                          : `Free · ${teacher.classes_that_day} ${teacher.classes_that_day === 1 ? "class" : "classes"} that day${over ? ` (limit ${limit})` : ""}`}
                      </span>
                    </Label>
                  );
                })}
              {options.data.teachers.length === 0 && (
                <p className="text-muted-foreground text-sm">
                  No other teachers are at work.
                </p>
              )}
              <Label
                htmlFor="cover-cancel"
                className={cn(
                  "hover:bg-muted/50 mt-2 flex items-center gap-3 rounded-md border border-dashed px-3 py-2 font-normal",
                  picked === CANCEL && "border-destructive",
                )}
              >
                <RadioGroupItem id="cover-cancel" value={CANCEL} />
                <span className="font-medium">Cancel the class that day</span>
                <span className="text-muted-foreground ml-auto text-xs">
                  Students are free that period
                </span>
              </Label>
            </RadioGroup>
            <div className="grid gap-1.5">
              <Label htmlFor="cover-note">Note (optional)</Label>
              <Input
                id="cover-note"
                maxLength={120}
                placeholder="e.g. Rina at board training"
                value={noteValue}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
        )}
      </QueryState>
    </DialogShell>
  );
}
