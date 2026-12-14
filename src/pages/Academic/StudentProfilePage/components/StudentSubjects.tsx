import {
  schoolKeys,
  useSchoolMutation,
  useStudentSubjects,
} from "@/api/hooks/useSchool";
import {
  setStudentSubjects,
  type ApiStudentSlot,
  type ApiStudentSubjects,
  type Religion,
} from "@/api/services/schoolService";
import Badge from "@/components/common/Badge";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import Checkbox from "@/components/common/Checkbox";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { QueryState } from "@/components/QueryState";
import { useState } from "react";
import { RELIGION_LABELS } from "../../ClassesPage/subjectPlan";
import { optionUnits, sourceLabel } from "./subjectOptions";

/** The student's subjects this year (PRD 11) and, for staff, their choices. */
export function StudentSubjects({
  studentId,
  canManage,
}: {
  studentId: string;
  canManage: boolean;
}) {
  const query = useStudentSubjects(studentId);
  const [editing, setEditing] = useState(false);
  return (
    <QueryState query={query} label="subjects" loadingClassName="h-64">
      {query.data &&
        (editing ? (
          <SubjectsEditor data={query.data} onDone={() => setEditing(false)} />
        ) : (
          <SubjectsView
            data={query.data}
            onEdit={
              canManage && query.data.status === "enrolled"
                ? () => setEditing(true)
                : undefined
            }
          />
        ))}
    </QueryState>
  );
}

function SubjectsView({
  data,
  onEdit,
}: {
  data: ApiStudentSubjects;
  onEdit?: () => void;
}) {
  const slotName = new Map(data.slots.map((s) => [s.id, s.name]));
  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle className="text-base">Subjects this year</CardTitle>
          <p className="text-muted-foreground text-sm">
            {[
              data.group_name && `Group: ${data.group_name}`,
              data.religion && `Religion: ${RELIGION_LABELS[data.religion]}`,
              `${data.subjects.length} subject${data.subjects.length === 1 ? "" : "s"}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data.complete ? (
            <Badge variant="secondary">Complete</Badge>
          ) : (
            <Badge variant="destructive">
              Missing: {data.missing.join(", ")}
            </Badge>
          )}
          {onEdit && (
            <Button size="sm" variant="outline" onClick={onEdit}>
              Change subjects
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {data.subjects.length ? (
          <ul className="divide-y rounded-lg border">
            {data.subjects.map((s) => (
              <li
                key={s.subject_id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5"
              >
                <span className="text-muted-foreground w-14 text-xs tabular-nums">
                  {s.code}
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium">
                  {s.name_en}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {s.is_fourth && <Badge variant="outline">4th subject</Badge>}
                  {s.slot_id && !s.is_fourth && (
                    <Badge variant="outline">
                      {slotName.get(s.slot_id) ?? "Choice"}
                    </Badge>
                  )}
                  {s.role === "group" && <Badge variant="outline">Group</Badge>}
                  {!s.in_gpa && <Badge variant="outline">Not in GPA</Badge>}
                  <span className="text-muted-foreground text-xs">
                    {sourceLabel(s.source)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-6 text-center text-sm">
            No subjects yet. Set up the class's subject plan under Classes.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function SubjectsEditor({
  data,
  onDone,
}: {
  data: ApiStudentSubjects;
  onDone: () => void;
}) {
  const [group, setGroup] = useState(data.group_name ?? "");
  const [religion, setReligion] = useState<Religion | "">(data.religion ?? "");
  const [picks, setPicks] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(data.slots.map((s) => [s.id, s.picked]))
  );
  // Only choices the user touched are sent; the rest keep (or follow) the server.
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const groupChanged = (group || null) !== data.group_name;

  const save = useSchoolMutation({
    mutationFn: () =>
      setStudentSubjects(data.student_id, data.enrollment_id, {
        ...(data.groups.length ? { group_name: group || null } : {}),
        religion: religion || null,
        // A changed group re-offers options; send only picks still meant.
        picks: groupChanged
          ? {}
          : Object.fromEntries(
              Object.entries(picks).filter(([slotId]) => touched.has(slotId))
            ),
      }),
    invalidate: [schoolKeys.student(data.student_id), schoolKeys.students],
    success: (result) =>
      result.complete
        ? "Subjects saved"
        : `Saved · still missing ${result.missing.join(", ")}`,
    onSuccess: onDone,
  });

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader>
        <CardTitle className="text-base">Change subjects</CardTitle>
        <p className="text-muted-foreground text-sm">
          Compulsory and group subjects follow the class plan. Marks already
          entered for a dropped subject are kept but leave the results.
        </p>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {data.groups.length > 0 && (
            <label className="grid gap-1.5 text-sm font-medium">
              Group
              <Select
                value={group || "none"}
                onValueChange={(v) => setGroup(v === "none" ? "" : v)}
              >
                <SelectTrigger aria-label="Group">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not chosen</SelectItem>
                  {data.groups.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          )}
          <label className="grid gap-1.5 text-sm font-medium">
            Religion
            <Select
              value={religion || "none"}
              onValueChange={(v) =>
                setReligion(v === "none" ? "" : (v as Religion))
              }
            >
              <SelectTrigger aria-label="Religion">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not recorded</SelectItem>
                {(Object.keys(RELIGION_LABELS) as Religion[]).map((r) => (
                  <SelectItem key={r} value={r}>
                    {RELIGION_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        </div>
        {groupChanged ? (
          <p className="text-muted-foreground rounded-lg bg-muted/40 px-3 py-2 text-xs">
            Save the new group first; its choices appear after saving.
          </p>
        ) : (
          data.slots.map((slot) => (
            <SlotPicker
              key={slot.id}
              slot={slot}
              value={picks[slot.id] ?? []}
              religionDriven={slot.kind === "religion" && !!religion}
              onChange={(ids) => {
                setPicks((p) => ({ ...p, [slot.id]: ids }));
                setTouched((t) => new Set(t).add(slot.id));
              }}
            />
          ))
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "Saving…" : "Save subjects"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SlotPicker({
  slot,
  value,
  religionDriven,
  onChange,
}: {
  slot: ApiStudentSlot;
  value: string[];
  religionDriven: boolean;
  onChange: (ids: string[]) => void;
}) {
  const units = optionUnits(slot);
  const chosen = units.filter((u) => u.ids.some((id) => value.includes(id)));
  const single = slot.max_picks === 1;
  const hint =
    slot.kind === "fourth"
      ? "One subject; only its grade point above 2 adds to the GPA."
      : slot.kind === "religion"
        ? religionDriven
          ? "Follows the religion unless you pick another option."
          : "Pick the student's religion subject."
        : `Pick ${slot.min_picks === slot.max_picks ? slot.max_picks : `${slot.min_picks}–${slot.max_picks}`}.`;

  return (
    <fieldset className="grid gap-2">
      <legend className="text-sm font-medium">{slot.name}</legend>
      <p className="text-muted-foreground text-xs">{hint}</p>
      {single ? (
        <Select
          value={chosen[0]?.key ?? "none"}
          onValueChange={(key) =>
            onChange(
              key === "none"
                ? []
                : (units.find((u) => u.key === key)?.ids ?? [])
            )
          }
        >
          <SelectTrigger aria-label={slot.name}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Not chosen</SelectItem>
            {units.map((u) => (
              <SelectItem key={u.key} value={u.key}>
                {u.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {units.map((u) => {
            const on = chosen.includes(u);
            const full = !on && chosen.length >= slot.max_picks;
            const id = `pick-${slot.id}-${u.key}`;
            return (
              <li key={u.key} className="flex items-center gap-2">
                <Checkbox
                  id={id}
                  checked={on}
                  disabled={full}
                  onCheckedChange={(v) =>
                    onChange(
                      v === true
                        ? [...value, ...u.ids]
                        : value.filter((x) => !u.ids.includes(x))
                    )
                  }
                />
                <label htmlFor={id} className="text-sm">
                  {u.label}
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
