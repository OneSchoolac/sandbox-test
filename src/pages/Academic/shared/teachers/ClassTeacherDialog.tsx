import { schoolKeys, useSchoolMutation, useSectionHeadcounts } from "@/api/hooks/useSchool";
import { setClassTeacher, type ApiTeacher } from "@/api/services/schoolService";
import { ChoiceCards } from "@/components/ChoiceCards";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { DialogShell } from "@/components/DialogShell";
import { StatusBadge } from "@/components/StatusBadge";
import { format, isAfter, parseISO } from "date-fns";
import { useId, useState } from "react";
import { sectionTitle, type ClassStructure } from "../school";
import { formatDate } from "../utils";

type ClassTeacherDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: ApiTeacher;
  structure: ClassStructure;
};

// Figma A03.08 · Make class teacher → PUT /class-sections/{id}/class-teacher
// with a start date (the API keeps the history; a future date applies then).
export function ClassTeacherDialog({ open, onOpenChange, teacher, structure }: ClassTeacherDialogProps) {
  const dateId = useId();
  const sections = structure.classes
    .filter((item) => item.departmentId && teacher.department_ids.includes(item.departmentId))
    .flatMap((item) => item.sections.map((section) => ({ section, className: item.name })));
  const current = structure.classes
    .flatMap((item) => item.sections)
    .filter((section) => section.class_teacher_profile_id === teacher.id);
  const { counts } = useSectionHeadcounts(sections.map(({ section }) => section.id));
  const [sectionId, setSectionId] = useState(current[0]?.id ?? sections[0]?.section.id ?? "");
  const [from, setFrom] = useState(format(new Date(), "yyyy-MM-dd"));

  const options = sections.map(({ section, className }) => {
    const students = counts.get(section.id);
    const size = students === undefined ? "" : ` · ${students} students`;
    const now = structure.teacherName(section.class_teacher_profile_id);
    const isCurrent = section.class_teacher_profile_id === teacher.id;
    return {
      value: section.id,
      title: (
        <span className="flex items-center gap-2">
          {sectionTitle(className, section.name)}
          {isCurrent && <StatusBadge tone="success">Current</StatusBadge>}
        </span>
      ),
      description: isCurrent ? `Current${size}` : `${now ? `Now: ${now}` : "No class teacher"}${size}`,
    };
  });

  const save = useSchoolMutation({
    mutationFn: async () => {
      // One class at a time: end the current duty from the same date.
      for (const section of current) {
        if (section.id !== sectionId) await setClassTeacher(section.id, null, from);
      }
      return setClassTeacher(sectionId, teacher.id, from);
    },
    invalidate: [schoolKeys.sections(structure.year?.id)],
    success: () => {
      const picked = sections.find(({ section }) => section.id === sectionId);
      const label = picked ? sectionTitle(picked.className, picked.section.name) : "the class";
      return isAfter(parseISO(from), new Date())
        ? `${teacher.name} becomes class teacher of ${label} on ${formatDate(from)}`
        : `${teacher.name} is now class teacher of ${label}`;
    },
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Make class teacher"
      description="A teacher can be class teacher of one class at a time. The change is saved in both teachers’ service records."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            size="lg"
            disabled={!sectionId || !from || save.isPending || current.some((section) => section.id === sectionId)}
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        {options.length ? (
          <ChoiceCards aria-label="Class" value={sectionId} onValueChange={setSectionId} options={options} indicator />
        ) : (
          <p className="text-muted-foreground text-sm">
            {teacher.name}’s departments have no sections
            {structure.year ? ` in ${structure.year.name}` : ""} yet.
          </p>
        )}
        <div className="grid gap-2">
          <Label htmlFor={dateId} className="font-semibold">
            From date
          </Label>
          <Input id={dateId} type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-11" />
          <p className="text-muted-foreground text-xs">The current class teacher stays until the day before.</p>
        </div>
      </div>
    </DialogShell>
  );
}
