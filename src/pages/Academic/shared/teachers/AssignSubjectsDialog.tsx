import {
  schoolKeys,
  useAssignmentsFor,
  useSchoolMutation,
  useSectionSubjects,
  useTeachers,
} from "@/api/hooks/useSchool";
import {
  replaceTeacherAssignments,
  type ApiTeacher,
  type ApiTeacherAssignment,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { StatusBadge } from "@/components/StatusBadge";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconAlertTriangle, IconBook2, IconPlus, IconX } from "@tabler/icons-react";
import { useId, useState } from "react";
import { sectionTitle, type ClassStructure } from "../school";

type Slot = { class_section_id: string; subject_id: string; label: string };
const keyOf = (slot: Pick<Slot, "class_section_id" | "subject_id">) =>
  `${slot.class_section_id}:${slot.subject_id}`;

function Picker({
  label,
  value,
  onValueChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={id} className="font-semibold">
        {label}
      </Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger id={id} className="w-full data-[size=default]:h-11">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

type AssignSubjectsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: ApiTeacher;
  assignments: ApiTeacherAssignment[];
  structure: ClassStructure;
};

// Figma A03.07 · Assign subjects → PUT /teachers/{id}/assignments (replaces the list;
// a slot held by another teacher moves, entered marks stay).
export function AssignSubjectsDialog({
  open,
  onOpenChange,
  teacher,
  assignments,
  structure,
}: AssignSubjectsDialogProps) {
  const classNameOf = (levelId: string) =>
    structure.classes.find((item) => item.id === levelId)?.name ?? "";
  const [list, setList] = useState<Slot[]>(() =>
    assignments.map((item) => ({
      class_section_id: item.class_section_id,
      subject_id: item.subject_id,
      label: `${sectionTitle(classNameOf(item.class_level_id), item.class_section_name)} · ${item.subject_name}`,
    }))
  );
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const original = new Set(assignments.map(keyOf));
  const current = new Set(list.map(keyOf));
  const addedCount = list.filter((slot) => !original.has(keyOf(slot))).length;
  const removedCount = assignments.filter((slot) => !current.has(keyOf(slot))).length;
  const changed = addedCount > 0 || removedCount > 0;

  const classes = structure.classes.filter((item) => item.sections.length);
  const schoolClass = classes.find((item) => item.id === classId);
  const subjects = useSectionSubjects(sectionId);

  // Who holds the picked slot now: teachers assigned in that section, then their slots.
  const inSection = useTeachers({ class_section_id: sectionId, page_size: 100 }, !!sectionId);
  const others = (inSection.data?.items ?? []).filter((item) => item.id !== teacher.id);
  const slotsOf = useAssignmentsFor(others.map((item) => item.id));

  const pending = sectionId && subjectId ? { class_section_id: sectionId, subject_id: subjectId } : null;
  const alreadyListed = !!pending && list.some((slot) => keyOf(slot) === keyOf(pending));
  const owner = pending
    ? others.find((other) =>
        (slotsOf.get(other.id) ?? []).some(
          (slot) => slot.class_section_id === pending.class_section_id && slot.subject_id === pending.subject_id
        )
      )
    : undefined;

  const pendingLabel = () => {
    const section = schoolClass?.sections.find((item) => item.id === sectionId);
    const subject = subjects.data?.items.find((item) => item.subject_id === subjectId);
    return `${sectionTitle(schoolClass?.name ?? "", section?.name ?? "")} · ${subject?.name_en ?? ""}`;
  };

  const add = () => {
    if (!pending || alreadyListed) return;
    setList((current) => [...current, { ...pending, label: pendingLabel() }]);
    setAdded((current) => new Set(current).add(keyOf(pending)));
    setSubjectId("");
  };

  const save = useSchoolMutation({
    mutationFn: () =>
      replaceTeacherAssignments(
        teacher.id,
        list.map(({ class_section_id, subject_id }) => ({ class_section_id, subject_id }))
      ),
    invalidate: [schoolKeys.teachers, schoolKeys.subjects],
    success: (result) => `${teacher.name} now teaches ${result.items.length} class-subjects`,
    onSuccess: () => onOpenChange(false),
  });

  const pronoun = teacher.gender === "female" ? "her" : teacher.gender === "male" ? "him" : "them";

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Assign subjects"
      description={`Choose a class, section and subject to add for ${teacher.name}. Marks entry opens for ${pronoun} in each assigned subject.`}
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="lg" disabled={save.isPending || !changed} onClick={() => save.mutate()}>
            {save.isPending ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <p className="text-sm">{addedCount > 0 || removedCount > 0 ? `${addedCount} to add${removedCount ? ` · ${removedCount} to remove` : ""}. Existing assignments stay in place unless removed below.` : "Pick one subject above, then select Add. You can add more before saving."}</p>
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <Picker
            label="Class"
            value={classId}
            onValueChange={(next) => {
              setClassId(next);
              setSectionId(classes.find((item) => item.id === next)?.sections[0]?.id ?? "");
              setSubjectId("");
            }}
            options={classes.map((item) => ({ value: item.id, label: item.name }))}
            placeholder="Choose"
          />
          <Picker
            label="Section"
            value={sectionId}
            onValueChange={(next) => {
              setSectionId(next);
              setSubjectId("");
            }}
            options={(schoolClass?.sections ?? []).map((section) => ({ value: section.id, label: section.name }))}
            placeholder="Choose"
          />
          <Picker
            label="Subject"
            value={subjectId}
            onValueChange={setSubjectId}
            options={(subjects.data?.items ?? []).map((subject) => ({
              value: subject.subject_id,
              label: subject.name_en,
            }))}
            placeholder={sectionId && subjects.data && !subjects.data.items.length ? "No subjects" : "Choose"}
          />
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={!pending || alreadyListed}
            onClick={add}
          >
            <IconPlus />
            Add
          </Button>
        </div>

        {sectionId && subjects.data && !subjects.data.items.length && (
          <p className="text-muted-foreground text-sm">
            This section has no subjects yet. Classes get subjects when they are added (copy
            from a sibling class).
          </p>
        )}
        {owner && pending && !alreadyListed && (
          <p className={cn("flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm", toneClass.warning)}>
            <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
            {pendingLabel()} is currently with {owner.name}. Adding it here moves it to{" "}
            {teacher.name}; marks already entered are kept.
          </p>
        )}
        {alreadyListed && (
          <p className="text-muted-foreground text-sm">{teacher.name} already teaches this class-subject.</p>
        )}

        {addedCount > 0 && <h3 className="text-sm font-semibold">To add ({addedCount})</h3>}
        {addedCount > 0 ? (
          <ul className="divide-y rounded-lg border">
            {list.filter((slot) => !original.has(keyOf(slot))).map((slot) => {
              const key = keyOf(slot);
              const isNew = added.has(key);
              return (
                <li key={key} className={cn("flex items-center gap-3 px-4 py-2.5", isNew && "bg-ring/5")}>
                  <IconBook2 className="text-muted-foreground size-4 shrink-0" />
                  <span className="flex-1 text-sm">{slot.label}</span>
                  {isNew && <StatusBadge tone="brand">New</StatusBadge>}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => {
                      setList((current) => current.filter((row) => keyOf(row) !== key));
                      setAdded((current) => {
                        const next = new Set(current);
                        next.delete(key);
                        return next;
                      });
                    }}
                  >
                    <IconX />
                    <span className="sr-only">Remove {slot.label}</span>
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted-foreground bg-muted/40 rounded-lg px-4 py-4 text-sm">Choose one subject above and select Add.</p>
        )}
        {assignments.length > 0 && <details className="rounded-lg border px-4 py-3 text-sm"><summary className="cursor-pointer font-semibold">Existing assignments ({assignments.length - removedCount})</summary><p className="text-muted-foreground mt-2">These stay assigned. Remove one here only if it should no longer be taught by {teacher.name}.</p><ul className="mt-2 divide-y">{list.filter((slot) => original.has(keyOf(slot))).map((slot) => <li key={keyOf(slot)} className="flex items-center gap-3 py-2"><IconBook2 className="size-4 text-muted-foreground" /><span className="flex-1">{slot.label}</span><Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => setList((current) => current.filter((row) => keyOf(row) !== keyOf(slot)))}><IconX /><span className="sr-only">Remove {slot.label}</span></Button></li>)}</ul></details>}
      </div>
    </DialogShell>
  );
}
