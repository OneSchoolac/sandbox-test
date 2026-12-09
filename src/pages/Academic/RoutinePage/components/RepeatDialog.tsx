import { routineKeys } from "@/api/hooks/useRoutine";
import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  duplicateEntry,
  type ApiRoutineEntry,
  type ApiSectionRoutine,
} from "@/api/services/routineService";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconAlertTriangle, IconCheck, IconLoader2, IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";
import { byWeekOrder, classPeriods, DAY_NAMES, DAY_SHORT, entryWhat, periodTimes, shortName, span } from "../utils";

type RepeatDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: ApiSectionRoutine;
  entry: ApiRoutineEntry;
};

type Status = "free" | "warn" | "blocked" | "here";

/**
 * Repeat a class on other days: same subject, teacher, room, group and notes.
 * Every day is checked at once, so the user only picks from days that work.
 */
export function RepeatDialog({ open, onOpenChange, data, entry }: RepeatDialogProps) {
  const schedule = data.schedule!;
  const periods = classPeriods(schedule.periods);
  const [periodId, setPeriodId] = useState(entry.bell_period_id);
  const [picked, setPicked] = useState<number[]>([]);
  const period = periods.find((p) => p.id === periodId)!;
  const days = [...schedule.weekdays].sort(byWeekOrder);
  const candidates = days.filter((d) => !(d === entry.weekday && periodId === entry.bell_period_id));

  const check = useQuery({
    queryKey: ["routine", "repeat-check", entry.id, periodId, candidates],
    queryFn: () =>
      duplicateEntry(entry.id, {
        targets: candidates.map((weekday) => ({ weekday, bell_period_id: periodId })),
        dry_run: true,
      }),
    enabled: candidates.length > 0,
    staleTime: 5_000,
  });
  const results = new Map((check.data?.results ?? []).map((r) => [r.weekday, r]));

  const statusOf = (day: number): Status | null => {
    if (day === entry.weekday && periodId === entry.bell_period_id) return "here";
    const r = results.get(day);
    if (!r) return null;
    if (r.error || r.clashes.length) return "blocked";
    return r.warnings.length ? "warn" : "free";
  };
  const usable = candidates.filter((d) => {
    const status = statusOf(d);
    return status === "free" || status === "warn";
  });
  const chosen = picked.filter((d) => usable.includes(d));

  const save = useSchoolMutation({
    mutationFn: () =>
      duplicateEntry(entry.id, {
        targets: chosen.map((weekday) => ({ weekday, bell_period_id: periodId })),
      }),
    invalidate: [routineKeys.all],
    success: (out) =>
      `${entryWhat(entry)} added on ${out.created.map((e) => DAY_NAMES[e.weekday]).join(", ")}`,
    onSuccess: (out) => {
      for (const r of out.results) for (const w of r.warnings) toast.warning(w.message);
      onOpenChange(false);
    },
  });

  const details = [entry.teacher && shortName(entry.teacher.name), entry.room?.name, entry.group_label]
    .filter(Boolean)
    .join(" · ");

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={`Repeat ${entryWhat(entry)} on other days`}
      description={`${data.section.label}${details ? ` · ${details}` : ""}. Every copy keeps the teacher, room, group and notes.`}
      onSubmit={(event) => {
        event.preventDefault();
        if (chosen.length) save.mutate();
      }}
      footer={
        <>
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" className="dark:bg-ring" disabled={!chosen.length || save.isPending}>
            {save.isPending
              ? "Adding…"
              : chosen.length
                ? `Add on ${chosen.length} ${chosen.length === 1 ? "day" : "days"}`
                : "Pick days"}
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        <div className="grid gap-1.5">
          <Label htmlFor="repeat-period">Period</Label>
          <Select
            value={periodId}
            onValueChange={(value) => {
              setPeriodId(value);
              setPicked([]);
            }}
          >
            <SelectTrigger id="repeat-period" className="w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periods.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.label} · {span(p.starts_at, p.ends_at)}
                  {p.id === entry.bell_period_id ? " (same as now)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <fieldset className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <legend className="text-sm font-semibold">Days</legend>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!usable.length}
              onClick={() => setPicked(usable.filter((d) => statusOf(d) === "free"))}
            >
              Pick every free day
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {days.map((day) => {
              const status = statusOf(day);
              const on = chosen.includes(day);
              const disabled = status !== "free" && status !== "warn";
              return (
                <Button
                  key={day}
                  type="button"
                  variant={on ? "default" : "outline"}
                  aria-pressed={on}
                  disabled={disabled}
                  className={cn("min-w-20 gap-1.5", on && "dark:bg-ring")}
                  onClick={() => setPicked(on ? picked.filter((d) => d !== day) : [...picked, day])}
                >
                  {status === null && <IconLoader2 className="animate-spin" aria-hidden />}
                  {status === "free" && <IconCheck className={cn(!on && toneTextClass.success)} aria-hidden />}
                  {status === "warn" && <IconAlertTriangle className={cn(!on && toneTextClass.warning)} aria-hidden />}
                  {status === "blocked" && <IconX className="text-destructive" aria-hidden />}
                  {DAY_SHORT[day]}
                  {status === "here" && <span className="text-xs">(now)</span>}
                </Button>
              );
            })}
          </div>
        </fieldset>

        <ul className="grid gap-1 text-sm" aria-live="polite">
          {days.map((day) => {
            const r = results.get(day);
            const times = periodTimes(period, day);
            if (!r) return null;
            const reason = r.error ?? r.clashes[0]?.message ?? r.warnings[0]?.message;
            if (!reason) return null;
            const blocked = !!(r.error || r.clashes.length);
            return (
              <li key={day} className={cn("flex gap-2", blocked ? "text-destructive" : toneTextClass.warning)}>
                <span className="w-24 shrink-0 font-medium">
                  {DAY_NAMES[day]}
                  {times?.changed && <span className="block text-xs opacity-80">{span(times.starts_at, times.ends_at)}</span>}
                </span>
                <span>{reason}</span>
              </li>
            );
          })}
        </ul>
        {check.isSuccess && usable.length === 0 && (
          <p className="text-muted-foreground text-sm">No other day is free at this period. Try another period.</p>
        )}
      </div>
    </DialogShell>
  );
}
