import {
  schoolKeys,
  useInstituteSubjects,
  useSchoolMutation,
  useSubjectPlan,
} from "@/api/hooks/useSchool";
import {
  getSubjectPlan,
  replaceSubjectPlan,
  type ApiInstituteSubject,
  type ApiSubjectPlan,
  type Religion,
  type ResultScheme,
  type SlotKind,
} from "@/api/services/schoolService";
import { ChipGroup } from "@/components/ChipGroup";
import Badge from "@/components/common/Badge";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetFooter from "@/components/common/Sheet/SheetFooter";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { Switch } from "@/components/common/Switch";
import { QueryState } from "@/components/QueryState";
import { Link } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";
import {
  combineQueries,
  type ClassRow,
  type ClassStructure,
} from "../../shared/school";
import {
  bodyFrom,
  draftFrom,
  draftProblems,
  GROUP_PRESETS,
  KIND_LABELS,
  newRow,
  placeOf,
  RELIGION_LABELS,
  SCHEME_LABELS,
  type Draft,
  type DraftRow,
  type DraftSlot,
} from "../subjectPlan";

type ClassSubjectsSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: ClassRow;
  structure: ClassStructure;
};

/** The class subject plan: what every student takes, what comes with a group,
 * and the choices students make (PRD 11). */
export function ClassSubjectsSheet({
  open,
  onOpenChange,
  row,
  structure,
}: ClassSubjectsSheetProps) {
  const plan = useSubjectPlan(row.id);
  const subjects = useInstituteSubjects();
  const query = combineQueries([plan, subjects]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">Subject plan · {row.name}</SheetTitle>
          <SheetDescription>
            Each student's subjects come from this plan: every-student subjects,
            their group's subjects and the choices they make. Mark entry and
            results list only the students who take a subject.
          </SheetDescription>
        </SheetHeader>
        <QueryState
          query={query}
          label="subject plan"
          loadingClassName="m-6 h-64"
        >
          {plan.data && subjects.data && (
            <PlanForm
              row={row}
              structure={structure}
              plan={plan.data}
              subjects={subjects.data.items}
              onClose={() => onOpenChange(false)}
            />
          )}
        </QueryState>
      </SheetContent>
    </Sheet>
  );
}

function PlanForm({
  row,
  structure,
  plan,
  subjects,
  onClose,
}: {
  row: ClassRow;
  structure: ClassStructure;
  plan: ApiSubjectPlan;
  subjects: ApiInstituteSubject[];
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(plan));
  const [search, setSearch] = useState("");
  const [groupInput, setGroupInput] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const problems = draftProblems(draft);

  const save = useSchoolMutation({
    mutationFn: () => replaceSubjectPlan(row.id, bodyFrom(draft)),
    invalidate: [
      schoolKeys.subjects,
      schoolKeys.subjectPlan(row.id),
      schoolKeys.classLevelSubjects(row.id),
      schoolKeys.sections(structure.year?.id),
      schoolKeys.students,
    ],
    success: (result) =>
      result.resolved_enrollments
        ? `Plan saved · ${result.resolved_enrollments} student${result.resolved_enrollments === 1 ? "" : "s"} updated`
        : `Plan saved for ${row.name}`,
    onSuccess: onClose,
  });

  const update = (fn: (d: Draft) => Draft) => setDraft((d) => fn(d));
  const setRow = (id: string, patch: Partial<DraftRow>) =>
    update((d) => ({
      ...d,
      rows: d.rows.map((r) => (r.subject_id === id ? { ...r, ...patch } : r)),
    }));
  const setSlot = (key: string, patch: Partial<DraftSlot>) =>
    update((d) => ({
      ...d,
      slots: d.slots.map((s) => (s.key === key ? { ...s, ...patch } : s)),
    }));

  const moveRow = (id: string, place: string) =>
    setRow(
      id,
      place.startsWith("slot:")
        ? { role: "choice", slot_key: place.slice(5) }
        : { role: place as DraftRow["role"], slot_key: null, religion: null }
    );

  const addGroup = (name: string) => {
    const value = name.trim();
    if (!value) return;
    update((d) =>
      d.groups.some((g) => g.toLowerCase() === value.toLowerCase())
        ? d
        : { ...d, groups: [...d.groups, value] }
    );
    setGroupInput("");
  };
  const removeGroup = (name: string) =>
    update((d) => ({
      ...d,
      groups: d.groups.filter((g) => g !== name),
      rows: d.rows.map((r) => ({
        ...r,
        groups: r.groups.filter((g) => g !== name),
      })),
      slots: d.slots.map((s) => (s.group === name ? { ...s, group: null } : s)),
    }));

  const addSlot = () =>
    update((d) => ({
      ...d,
      slots: [
        ...d.slots,
        {
          key: `new-${Date.now()}`,
          name: d.slots.some((s) => s.kind === "religion")
            ? "Electives"
            : "Religion",
          kind: d.slots.some((s) => s.kind === "religion")
            ? "elective"
            : "religion",
          min_picks: 1,
          max_picks: 1,
          group: null,
        },
      ],
    }));
  const removeSlot = (key: string) =>
    update((d) => ({
      ...d,
      slots: d.slots.filter((s) => s.key !== key),
      rows: d.rows.map((r) =>
        r.slot_key === key
          ? { ...r, role: "compulsory", slot_key: null, religion: null }
          : r
      ),
    }));

  const copy = async (classId: string) => {
    setCopyFrom(classId);
    try {
      const other = await getSubjectPlan(classId);
      setDraft(draftFrom(other));
      toast.info("Plan copied. Review it, then save.");
    } catch {
      toast.error("Couldn't load that class's plan.");
    }
  };

  const used = new Set(draft.rows.map((r) => r.subject_id));
  const term = search.trim().toLowerCase();
  const addable = term
    ? subjects
        .filter(
          (s) =>
            !used.has(s.id) &&
            `${s.name_en} ${s.code}`.toLowerCase().includes(term)
        )
        .slice(0, 8)
    : [];
  const others = structure.classes.filter((c) => c.id !== row.id);
  const places = [
    { value: "compulsory", label: "Every student" },
    ...(draft.groups.length
      ? [{ value: "group", label: "Group subject" }]
      : []),
    ...draft.slots.map((s) => ({
      value: `slot:${s.key}`,
      label: `Choice: ${s.name}`,
    })),
  ];
  const rowsOf = (pred: (r: DraftRow) => boolean) => draft.rows.filter(pred);

  const rowProps = {
    groups: draft.groups,
    places,
    onMove: moveRow,
    onChange: setRow,
    onRemove: (id: string) =>
      update((d) => ({
        ...d,
        rows: d.rows.filter((r) => r.subject_id !== id),
      })),
  };

  return (
    <>
      <div className="grid flex-1 content-start gap-6 overflow-y-auto px-6 py-5">
        <section className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">
            Results
            <Select
              value={draft.result_scheme}
              onValueChange={(value) =>
                update((d) => ({ ...d, result_scheme: value as ResultScheme }))
              }
            >
              <SelectTrigger aria-label="Result scheme">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SCHEME_LABELS) as ResultScheme[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {SCHEME_LABELS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          {others.length > 0 && (
            <label className="grid gap-1.5 text-sm font-medium">
              Start from another class
              <Select value={copyFrom} onValueChange={copy}>
                <SelectTrigger aria-label="Copy plan from class">
                  <SelectValue placeholder="Copy a class's plan" />
                </SelectTrigger>
                <SelectContent>
                  {others.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          )}
        </section>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Groups</h3>
          <p className="text-muted-foreground text-xs">
            Classes that split into streams (SSC, HSC, Dakhil, Alim). Leave
            empty for classes without groups.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {draft.groups.map((g) => (
              <Badge key={g} variant="secondary" className="gap-1 pr-1">
                {g}
                <button
                  type="button"
                  onClick={() => removeGroup(g)}
                  className="hover:bg-muted rounded-full p-0.5"
                >
                  <X className="size-3" />
                  <span className="sr-only">Remove group {g}</span>
                </button>
              </Badge>
            ))}
            <Input
              value={groupInput}
              onChange={(e) => setGroupInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addGroup(groupInput);
                }
              }}
              placeholder="Add a group"
              aria-label="Add a group"
              className="h-8 w-36"
            />
            {!draft.groups.length &&
              GROUP_PRESETS.map((preset) => (
                <Button
                  key={preset.join()}
                  size="sm"
                  variant="outline"
                  onClick={() => update((d) => ({ ...d, groups: preset }))}
                >
                  {preset.join(" / ")}
                </Button>
              ))}
          </div>
        </section>

        <PlanSection
          title="Every student"
          hint="Compulsory subjects every student of the class takes."
          rows={rowsOf((r) => r.role === "compulsory")}
          {...rowProps}
        />
        {draft.groups.length > 0 && (
          <PlanSection
            title="Group subjects"
            hint="Taken by students of the groups you tick."
            rows={rowsOf((r) => r.role === "group")}
            showGroups
            {...rowProps}
          />
        )}

        {draft.slots.map((slot) => (
          <section key={slot.key} className="grid gap-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid min-w-36 flex-1 gap-1 text-xs font-medium">
                Choice name
                <Input
                  value={slot.name}
                  onChange={(e) => setSlot(slot.key, { name: e.target.value })}
                  className="h-8"
                />
              </label>
              <label className="grid gap-1 text-xs font-medium">
                Kind
                <Select
                  value={slot.kind}
                  onValueChange={(value) =>
                    setSlot(slot.key, {
                      kind: value as SlotKind,
                      min_picks: 1,
                      max_picks: 1,
                    })
                  }
                >
                  <SelectTrigger className="h-8 w-36" aria-label="Choice kind">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(KIND_LABELS) as SlotKind[]).map((k) => (
                      <SelectItem key={k} value={k}>
                        {KIND_LABELS[k]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              {slot.kind === "elective" && (
                <div className="flex items-end gap-2">
                  <label className="grid gap-1 text-xs font-medium">
                    Pick at least
                    <Input
                      type="number"
                      min={0}
                      max={20}
                      value={slot.min_picks}
                      onChange={(e) =>
                        setSlot(slot.key, {
                          min_picks: Number(e.target.value) || 0,
                        })
                      }
                      className="h-8 w-20"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">
                    at most
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      value={slot.max_picks}
                      onChange={(e) =>
                        setSlot(slot.key, {
                          max_picks: Number(e.target.value) || 1,
                        })
                      }
                      className="h-8 w-20"
                    />
                  </label>
                </div>
              )}
              {draft.groups.length > 0 && (
                <label className="grid gap-1 text-xs font-medium">
                  For
                  <Select
                    value={slot.group ?? "all"}
                    onValueChange={(value) =>
                      setSlot(slot.key, {
                        group: value === "all" ? null : value,
                      })
                    }
                  >
                    <SelectTrigger
                      className="h-8 w-36"
                      aria-label="Who makes this choice"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Every group</SelectItem>
                      {draft.groups.map((g) => (
                        <SelectItem key={g} value={g}>
                          {g}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              )}
              <Button
                size="icon"
                variant="ghost"
                onClick={() => removeSlot(slot.key)}
                className="size-8"
              >
                <X className="size-4" />
                <span className="sr-only">Remove choice {slot.name}</span>
              </Button>
            </div>
            <PlanSection
              title="Options"
              hint={[
                slot.kind === "religion"
                  ? "Each student gets the option of their religion automatically."
                  : slot.kind === "fourth"
                    ? "One per student; only its grade point above 2 adds to the GPA."
                    : "Counted like any other subject.",
                draft.groups.length && slot.kind !== "religion"
                  ? "Tick groups to offer an option to some groups only."
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
              rows={rowsOf(
                (r) => r.role === "choice" && r.slot_key === slot.key
              )}
              showGroups={draft.groups.length > 0}
              religion={slot.kind === "religion"}
              bare
              {...rowProps}
            />
          </section>
        ))}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={addSlot}>
            <Plus className="size-4" />
            Add a choice
          </Button>
        </div>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Add subjects</h3>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search the school's subjects by name or code"
            aria-label="Search subjects to add"
          />
          {addable.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {addable.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {s.name_en}{" "}
                    <span className="text-muted-foreground text-xs">
                      {s.code}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      update((d) => ({ ...d, rows: [...d.rows, newRow(s)] }))
                    }
                  >
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {term && !addable.length && (
            <p className="text-muted-foreground text-xs">
              No unused subject matches “{search}”.
            </p>
          )}
          <p className="text-muted-foreground text-xs">
            Missing a subject?{" "}
            <Link
              to="/classes"
              search={{ tab: "subjects" }}
              className="text-ring font-medium hover:underline"
              onClick={onClose}
            >
              Add it from the directory
            </Link>
            .
          </p>
        </section>

        {problems.length > 0 && (
          <ul className="text-destructive grid gap-1 text-xs">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </div>
      <SheetFooter className="flex-row items-center justify-end gap-2 border-t px-6 py-4">
        <span className="text-muted-foreground mr-auto text-xs">
          {draft.rows.length} subject{draft.rows.length === 1 ? "" : "s"}
        </span>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={save.isPending || problems.length > 0}
          onClick={() => save.mutate()}
        >
          {save.isPending ? "Saving…" : "Save plan"}
        </Button>
      </SheetFooter>
    </>
  );
}

type SectionProps = {
  title: string;
  hint: string;
  rows: DraftRow[];
  groups: string[];
  places: { value: string; label: string }[];
  showGroups?: boolean;
  religion?: boolean;
  bare?: boolean;
  onMove: (id: string, place: string) => void;
  onChange: (id: string, patch: Partial<DraftRow>) => void;
  onRemove: (id: string) => void;
};

function PlanSection({
  title,
  hint,
  rows,
  groups,
  places,
  showGroups,
  religion,
  bare,
  onMove,
  onChange,
  onRemove,
}: SectionProps) {
  return (
    <section className="grid gap-2">
      <div>
        <h3
          className={bare ? "text-xs font-semibold" : "text-sm font-semibold"}
        >
          {title}
        </h3>
        <p className="text-muted-foreground text-xs">{hint}</p>
      </div>
      {rows.length ? (
        <ul className="divide-y rounded-lg border">
          {rows.map((row) => (
            <li key={row.subject_id} className="grid gap-2 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 text-sm font-medium">
                  <span className="block truncate">{row.name}</span>
                  <span className="text-muted-foreground text-xs font-normal">
                    {row.code}
                  </span>
                </span>
                <Select
                  value={placeOf(row)}
                  onValueChange={(v) => onMove(row.subject_id, v)}
                >
                  <SelectTrigger
                    className="h-8 w-40"
                    aria-label={`Move ${row.name}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {places.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={() => onRemove(row.subject_id)}
                >
                  <X className="size-4" />
                  <span className="sr-only">Remove {row.name}</span>
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="text-muted-foreground flex items-center gap-1.5">
                  <Switch
                    checked={row.in_gpa}
                    onCheckedChange={(v) =>
                      onChange(row.subject_id, { in_gpa: v })
                    }
                    aria-label={`${row.name} counts in GPA`}
                  />
                  Counts in GPA
                </label>
                <label className="text-muted-foreground flex items-center gap-1.5">
                  Paired as
                  <Input
                    value={row.pair_key}
                    onChange={(e) =>
                      onChange(row.subject_id, { pair_key: e.target.value })
                    }
                    placeholder="e.g. Bangla"
                    className="h-7 w-28 text-xs"
                    aria-label={`${row.name} paired subject`}
                  />
                </label>
                {religion && (
                  <Select
                    value={row.religion ?? "none"}
                    onValueChange={(v) =>
                      onChange(row.subject_id, {
                        religion: v === "none" ? null : (v as Religion),
                      })
                    }
                  >
                    <SelectTrigger
                      className="h-7 w-36 text-xs"
                      aria-label={`${row.name} religion`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Any religion</SelectItem>
                      {(Object.keys(RELIGION_LABELS) as Religion[]).map((r) => (
                        <SelectItem key={r} value={r}>
                          {RELIGION_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {showGroups && groups.length > 0 && (
                  <ChipGroup
                    type="multiple"
                    aria-label={`Groups for ${row.name}`}
                    value={row.groups}
                    onValueChange={(v) =>
                      onChange(row.subject_id, { groups: v })
                    }
                    options={groups.map((g) => ({ value: g, label: g }))}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground rounded-lg border border-dashed px-3 py-4 text-center text-xs">
          No subjects here yet.
        </p>
      )}
    </section>
  );
}
