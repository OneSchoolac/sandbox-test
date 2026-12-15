import {
  schoolKeys,
  useActiveTeachers,
  useSchoolMutation,
} from "@/api/hooks/useSchool";
import { routineKeys } from "@/api/hooks/useRoutine";
import {
  listTeacherAssignments,
  replaceTeacherAssignments,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useId, useState } from "react";

const NONE = "none";

type SubjectTeacherDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** e.g. "Ebtedayi 2 · Section A" */
  sectionLabel: string;
  sectionId: string;
  subject: { id: string; name: string };
  current: { id: string; name: string } | null;
};

/**
 * Pick who teaches one subject in one section, from the class side.
 * PUT /teachers/{id}/assignments replaces a teacher's whole list, so this adds
 * (or removes) the one slot on top of what the teacher already has; the API
 * moves a slot another teacher holds.
 */
export function SubjectTeacherDialog({
  open,
  onOpenChange,
  sectionLabel,
  sectionId,
  subject,
  current,
}: SubjectTeacherDialogProps) {
  const id = useId();
  const teachers = useActiveTeachers(open);
  const [teacherId, setTeacherId] = useState(current?.id ?? NONE);
  const slot = { class_section_id: sectionId, subject_id: subject.id };
  const isSlot = (a: { class_section_id: string; subject_id: string }) =>
    a.class_section_id === sectionId && a.subject_id === subject.id;

  const options = teachers.data?.items ?? [];
  const picked = options.find((item) => item.id === teacherId);
  const changed = teacherId !== (current?.id ?? NONE);

  const save = useSchoolMutation({
    mutationFn: async () => {
      if (teacherId === NONE) {
        if (!current) return;
        const { items } = await listTeacherAssignments(current.id);
        await replaceTeacherAssignments(
          current.id,
          items.filter((a) => !isSlot(a)).map(pick)
        );
        return;
      }
      const { items } = await listTeacherAssignments(teacherId);
      if (items.some(isSlot)) return;
      await replaceTeacherAssignments(teacherId, [...items.map(pick), slot]);
    },
    invalidate: [schoolKeys.teachers, schoolKeys.subjects, routineKeys.all],
    success: () =>
      teacherId === NONE
        ? `${subject.name} in ${sectionLabel} has no teacher now`
        : `${picked?.name ?? "Teacher"} now teaches ${subject.name} in ${sectionLabel}`,
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={`Teacher for ${subject.name}`}
      description={`${sectionLabel}. Marks entry for this subject opens for the teacher you pick.`}
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            size="lg"
            disabled={!changed || save.isPending}
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor={id} className="font-semibold">
            Teacher
          </Label>
          <Select value={teacherId} onValueChange={setTeacherId}>
            <SelectTrigger id={id} className="w-full data-[size=default]:h-11">
              <SelectValue
                placeholder={teachers.isPending ? "Loading teachers…" : "Choose"}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>No teacher</SelectItem>
              {options.map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.name}
                  {teacher.designation ? ` · ${teacher.designation}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {current && changed && teacherId !== NONE && (
          <p
            className={cn(
              "flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm",
              toneClass.warning
            )}
          >
            <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
            {subject.name} moves from {current.name} to {picked?.name}. Marks
            already entered are kept.
          </p>
        )}
      </div>
    </DialogShell>
  );
}

const pick = (a: { class_section_id: string; subject_id: string }) => ({
  class_section_id: a.class_section_id,
  subject_id: a.subject_id,
});
