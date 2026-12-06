import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import { replaceSubjectClassLevels } from "@/api/services/schoolService";
import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import type { ApiInstituteSubject } from "@/api/services/schoolService";
import type { ClassStructure } from "../../shared/school";
import { useState } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: ApiInstituteSubject;
  structure: ClassStructure;
};

export function ManageSubjectClassesDialog({ open, onOpenChange, subject, structure }: Props) {
  const classes = structure.classes;
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(subject.class_level_ids)
  );

  const save = useSchoolMutation({
    mutationFn: () => replaceSubjectClassLevels(subject.id, [...selected]),
    invalidate: [schoolKeys.subjects, schoolKeys.sections(structure.year?.id)],
    success: () => `Class assignments updated for ${subject.name_en}`,
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={`Assign ${subject.name_en} to classes`}
      description={`Choose every class that uses this subject. Existing sections in ${structure.year?.name ?? "the current academic year"} update now; new sections inherit the mapping.`}
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            size="lg"
            disabled={save.isPending || structure.query.isPending || structure.query.isError}
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Saving…" : "Save assignments"}
          </Button>
        </>
      }
    >
      {structure.query.isPending ? (
        <p className="text-muted-foreground rounded-lg bg-muted/40 px-4 py-8 text-center text-sm">
          Loading classes…
        </p>
      ) : structure.query.isError ? (
        <p className="text-destructive rounded-lg bg-muted/40 px-4 py-8 text-center text-sm">
          Classes could not be loaded. Close this window and try again.
        </p>
      ) : classes.length ? (
        <div className="grid gap-3">
          {classes.map((classLevel) => (
            <CheckboxField
              key={classLevel.id}
              checked={selected.has(classLevel.id)}
              onCheckedChange={(checked) => setSelected((current) => {
                const next = new Set(current);
                if (checked) next.add(classLevel.id);
                else next.delete(classLevel.id);
                return next;
              })}
              label={classLevel.name}
              description={classLevel.sections.length
                ? `${classLevel.sections.length} section${classLevel.sections.length === 1 ? "" : "s"} this year`
                : "No sections this year; new sections will inherit this subject"}
            />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground rounded-lg bg-muted/40 px-4 py-8 text-center text-sm">
          Add a class before assigning this subject.
        </p>
      )}
    </DialogShell>
  );
}
