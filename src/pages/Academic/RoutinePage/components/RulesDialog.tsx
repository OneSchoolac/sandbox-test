import { routineKeys, useRoutineSettings, useTargets } from "@/api/hooks/useRoutine";
import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  putRoutineSettings,
  putTargets,
  type ApiSectionRoutine,
} from "@/api/services/routineService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { useState } from "react";

type RulesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The class level whose weekly plan is edited, with the section's subjects. */
  level: { id: string; name: string } | null;
  subjects: ApiSectionRoutine["subjects"];
};

const clampLimit = (value: string) => Math.min(15, Math.max(1, Math.round(Number(value) || 0)));

/**
 * Routine rules: the most classes a teacher should have in a day (a warning,
 * never a block), and how many periods a week each subject should get.
 */
export function RulesDialog({ open, onOpenChange, level, subjects }: RulesDialogProps) {
  const settings = useRoutineSettings();
  const targets = useTargets(level?.id);
  const [limit, setLimit] = useState<string | null>(null);
  const [plan, setPlan] = useState<Record<string, string> | null>(null);

  const limitValue = limit ?? String(settings.data?.teacher_daily_limit ?? "");
  const saved = Object.fromEntries(
    (targets.data?.targets ?? []).map((t) => [t.subject_id, String(t.periods_per_week)])
  );
  const planValue = plan ?? saved;
  const badLimit = limitValue !== "" && (Number(limitValue) < 1 || Number(limitValue) > 15);

  const save = useSchoolMutation({
    mutationFn: async () => {
      if (limit !== null) await putRoutineSettings({ teacher_daily_limit: clampLimit(limit) });
      if (plan !== null && level)
        await putTargets(
          level.id,
          Object.entries(plan)
            .filter(([, n]) => Number(n) > 0)
            .map(([subject_id, n]) => ({ subject_id, periods_per_week: Math.min(40, Math.round(Number(n))) }))
        );
    },
    invalidate: [routineKeys.all],
    success: () => "Routine rules saved",
    onSuccess: () => onOpenChange(false),
  });

  const total = Object.values(planValue).reduce((sum, n) => sum + (Number(n) || 0), 0);

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Routine rules"
      description="Rules warn while you build a routine. They never stop you saving."
      onSubmit={(event) => {
        event.preventDefault();
        if (!badLimit) save.mutate();
      }}
      footer={
        <>
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="lg"
            className="dark:bg-ring"
            disabled={badLimit || save.isPending || (limit === null && plan === null)}
          >
            {save.isPending ? "Saving…" : "Save rules"}
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        <QueryState query={settings} label="the rules" loadingClassName="h-16">
          <div className="grid gap-1.5">
            <Label htmlFor="rules-limit">Most classes a teacher should take in one day</Label>
            <Input
              id="rules-limit"
              type="number"
              min={1}
              max={15}
              className="w-28"
              aria-invalid={badLimit}
              value={limitValue}
              onChange={(e) => setLimit(e.target.value)}
            />
            <p className={badLimit ? "text-destructive text-xs" : "text-muted-foreground text-xs"}>
              {badLimit
                ? "Use a number from 1 to 15."
                : "More than this earns a warning, in the routine and when arranging cover. Applies to the whole school."}
            </p>
          </div>
        </QueryState>

        {level && (
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold">Periods a week in {level.name}</legend>
            <p className="text-muted-foreground -mt-1 text-sm">
              Every section of {level.name} uses this plan. The sheet shows how many are placed, and adding more
              than planned earns a warning. Leave blank for no plan.
            </p>
            <QueryState query={targets} label="the weekly plan" loadingClassName="h-32">
              {subjects.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  This class has no subject list yet. Add subjects in Classes & Subjects.
                </p>
              ) : (
                <div className="grid gap-1.5">
                  {subjects.map((subject) => (
                    <div key={subject.id} className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-3">
                      <Label htmlFor={`target-${subject.id}`} className="font-normal">
                        {subject.name}
                        <span className="text-muted-foreground ml-1 text-xs">{subject.code}</span>
                      </Label>
                      <Input
                        id={`target-${subject.id}`}
                        type="number"
                        min={0}
                        max={40}
                        placeholder="—"
                        value={planValue[subject.id] ?? ""}
                        onChange={(e) => setPlan({ ...planValue, [subject.id]: e.target.value })}
                      />
                    </div>
                  ))}
                  <p className="text-muted-foreground text-right text-xs tabular-nums">
                    {total} periods a week planned
                  </p>
                </div>
              )}
            </QueryState>
          </fieldset>
        )}
      </div>
    </DialogShell>
  );
}
