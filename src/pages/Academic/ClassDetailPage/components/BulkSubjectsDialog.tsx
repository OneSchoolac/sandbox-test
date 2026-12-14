import {
  schoolKeys,
  useSchoolMutation,
  useSubjectPlan,
} from "@/api/hooks/useSchool";
import {
  bulkSetStudentSubjects,
  type ApiPlanSlot,
  type ApiStudentRow,
  type ApiSubjectPlan,
} from "@/api/services/schoolService";
import Badge from "@/components/common/Badge";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { useState } from "react";
import { fullName } from "../../shared/school";

const KEEP = "__keep";

type Unit = { key: string; label: string; ids: string[] };

/** A slot's options for one group, papers sharing a pair key as one pick. */
function units(
  plan: ApiSubjectPlan,
  slot: ApiPlanSlot,
  group: string | null
): Unit[] {
  const out = new Map<string, Unit>();
  for (const s of plan.subjects) {
    if (
      s.slot_id !== slot.id ||
      (s.groups.length && (!group || !s.groups.includes(group)))
    )
      continue;
    const key = s.pair_key ? `pair:${s.pair_key}` : s.subject_id;
    const unit = out.get(key);
    if (unit) unit.ids.push(s.subject_id);
    else out.set(key, { key, label: s.name_en, ids: [s.subject_id] });
  }
  for (const unit of out.values())
    if (unit.ids.length > 1)
      unit.label = `${unit.label.replace(/ 1st Paper$/, "")} (${unit.ids.length} papers)`;
  return [...out.values()];
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classLevelId: string;
  students: ApiStudentRow[];
};

/** Section › Students › Set subjects: one group and/or choices for many
 * students at once (PRD 11 §4.5). Religion subjects follow each student's
 * religion, so they aren't set here. */
export function BulkSubjectsDialog(props: Props) {
  const plan = useSubjectPlan(props.classLevelId);
  if (plan.data)
    return (
      <Body {...props} plan={plan.data} key={props.open ? "open" : "closed"} />
    );
  return (
    <Shell {...props} footer={null}>
      <QueryState query={plan} label="subject plan" loadingClassName="h-64">
        {null}
      </QueryState>
    </Shell>
  );
}

function Shell({
  open,
  onOpenChange,
  footer,
  children,
}: Pick<Props, "open" | "onOpenChange"> & {
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Set subjects"
      description="Choose the students, then the group or choices they share. Anything left on “Keep” stays as each student has it."
      footer={footer}
    >
      {children}
    </DialogShell>
  );
}

function Body({
  plan,
  students,
  open,
  onOpenChange,
}: Props & { plan: ApiSubjectPlan }) {
  const [selected, setSelected] = useState<Set<string>>(
    () =>
      new Set(
        students
          .filter((s) => s.subjects_incomplete && s.enrollment)
          .map((s) => s.enrollment!.id)
      )
  );
  const [group, setGroup] = useState(KEEP);
  const [picks, setPicks] = useState<Record<string, string[]>>({});

  const chosen = students.filter(
    (s) => s.enrollment && selected.has(s.enrollment.id)
  );
  const groupsOfChosen = new Set(
    chosen.map((s) => s.enrollment?.group_name ?? null)
  );
  // Options depend on the group: with "Keep", only students of one group can share choices.
  const effective =
    group !== KEEP
      ? group
      : groupsOfChosen.size === 1
        ? [...groupsOfChosen][0]
        : null;
  const mixed =
    group === KEEP && plan.groups.length > 0 && groupsOfChosen.size > 1;
  const slots = plan.slots.filter(
    (slot) =>
      slot.kind !== "religion" &&
      (slot.group === null || slot.group === effective)
  );
  const missing = students.filter((s) => s.subjects_incomplete && s.enrollment);

  const save = useSchoolMutation({
    mutationFn: () =>
      bulkSetStudentSubjects({
        enrollment_ids: [...selected],
        set_group: group !== KEEP,
        ...(group !== KEEP ? { group_name: group } : {}),
        picks: Object.fromEntries(
          Object.entries(picks).filter(
            ([id, ids]) => ids.length && slots.some((s) => s.id === id)
          )
        ),
      }),
    invalidate: [schoolKeys.students, schoolKeys.all],
    success: (r) =>
      r.incomplete
        ? `${r.updated} student${r.updated === 1 ? "" : "s"} updated · ${r.incomplete} still missing choices`
        : `${r.updated} student${r.updated === 1 ? "" : "s"} updated`,
    onSuccess: () => onOpenChange(false),
  });

  const toggle = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const nothing =
    group === KEEP && !Object.values(picks).some((ids) => ids.length);

  const footer = (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => onOpenChange(false)}
      >
        Cancel
      </Button>
      <Button
        type="button"
        disabled={
          !selected.size ||
          nothing ||
          (mixed &&
            group === KEEP &&
            Object.values(picks).some((ids) => ids.length)) ||
          save.isPending
        }
        onClick={() => save.mutate()}
      >
        {save.isPending ? "Saving…" : `Apply to ${selected.size} student${selected.size === 1 ? "" : "s"}`}
      </Button>
    </>
  );

  return (
    <Shell open={open} onOpenChange={onOpenChange} footer={footer}>
      <div className="grid gap-5">
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <strong>{selected.size} selected</strong>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                setSelected(
                  new Set(
                    students.flatMap((s) =>
                      s.enrollment ? [s.enrollment.id] : []
                    )
                  )
                )
              }
            >
              All
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={!missing.length}
              onClick={() =>
                setSelected(new Set(missing.map((s) => s.enrollment!.id)))
              }
            >
              Missing choices ({missing.length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setSelected(new Set())}
            >
              None
            </Button>
          </div>
          <ul className="max-h-56 divide-y overflow-y-auto rounded-lg border">
            {students.map((row) =>
              row.enrollment ? (
                <li key={row.enrollment.id}>
                  <label className="hover:bg-muted/50 flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                    <Checkbox
                      checked={selected.has(row.enrollment.id)}
                      onCheckedChange={() => toggle(row.enrollment!.id)}
                    />
                    <span className="text-muted-foreground w-7 text-right tabular-nums">
                      {row.enrollment.roll_number ?? "—"}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {fullName(row.student)}
                    </span>
                    {row.enrollment.group_name && (
                      <span className="text-muted-foreground text-xs">
                        {row.enrollment.group_name}
                      </span>
                    )}
                    {row.subjects_incomplete && (
                      <Badge variant="destructive">Missing choices</Badge>
                    )}
                  </label>
                </li>
              ) : null
            )}
          </ul>
        </div>

        {plan.groups.length > 0 && (
          <label className="grid gap-1.5 text-sm font-medium sm:max-w-xs">
            Group
            <Select
              value={group}
              onValueChange={(v) => {
                setGroup(v);
                setPicks({});
              }}
            >
              <SelectTrigger aria-label="Group">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={KEEP}>Keep each student's group</SelectItem>
                {plan.groups.map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        )}

        {mixed ? (
          <p className="text-muted-foreground bg-muted/40 rounded-lg px-3 py-2 text-xs">
            The selected students are in different groups. Choose a group above,
            or select students of one group, to set their choices.
          </p>
        ) : (
          slots.map((slot) => {
            const options = units(plan, slot, effective);
            const value = picks[slot.id] ?? [];
            const count = options.filter((u) =>
              u.ids.every((id) => value.includes(id))
            ).length;
            return (
              <fieldset key={slot.id} className="grid gap-2">
                <legend className="text-sm font-medium">
                  {slot.name}{" "}
                  <span className="text-muted-foreground font-normal">
                    ·{" "}
                    {slot.max_picks === 1
                      ? "pick one"
                      : `pick ${slot.min_picks}–${slot.max_picks}`}{" "}
                    · leave empty to keep
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {options.map((u) => {
                    const on = u.ids.every((id) => value.includes(id));
                    return (
                      <label
                        key={u.key}
                        className="has-[:checked]:border-ring has-[:checked]:bg-ring/5 flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm"
                      >
                        <Checkbox
                          checked={on}
                          disabled={
                            !on && slot.max_picks > 1 && count >= slot.max_picks
                          }
                          onCheckedChange={(checked) =>
                            setPicks((p) => {
                              const rest = (p[slot.id] ?? []).filter(
                                (id) => !u.ids.includes(id)
                              );
                              return {
                                ...p,
                                [slot.id]: checked
                                  ? slot.max_picks === 1
                                    ? u.ids
                                    : [...rest, ...u.ids]
                                  : rest,
                              };
                            })
                          }
                        />
                        {u.label}
                      </label>
                    );
                  })}
                  {!options.length && (
                    <p className="text-muted-foreground text-xs">
                      No options for this group.
                    </p>
                  )}
                </div>
              </fieldset>
            );
          })
        )}
      </div>
    </Shell>
  );
}
