import { reportError } from "@/api/errors";
import {
  schoolKeys,
  useInstituteSubjects,
  useSchoolMutation,
} from "@/api/hooks/useSchool";
import {
  createClassLevel,
  createSection,
  listClassLevelSubjects,
  replaceClassLevelSubjects,
} from "@/api/services/schoolService";
import { CheckboxField } from "@/components/CheckboxField";
import { Switch } from "@/components/common/Switch";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormItem from "@/components/common/Form/FormItem";
import FormMessage from "@/components/common/Form/FormMessage";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import {
  FieldLabel,
  FormTextField,
} from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { DEFAULT_SECTION_NAME } from "@/utils/sections";
import { FormProvider, useForm } from "react-hook-form";
import { codeFrom, type ClassStructure } from "../../shared/school";
import { classSchema, type ClassValues } from "../schema";
import { SectionNamesInput } from "./SectionNamesInput";

type ClassDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  structure: ClassStructure;
  /** "Add class" on a department card pre-fills that department. */
  departmentId?: string;
};

// Figma A04.02 · Add class with sections. Creates the class, then this year's
// sections, then copies the subject list from a sibling class.
export function ClassDialog({
  open,
  onOpenChange,
  structure,
  departmentId,
}: ClassDialogProps) {
  const { year, departments, classes, teachers } = structure;
  const subjects = useInstituteSubjects();
  const form = useForm<ClassValues>({
    resolver: zodResolver(classSchema),
    defaultValues: {
      departmentId: departmentId ?? "",
      name: "",
      usesSections: true,
      sections: ["A", "B"],
      seats: "55",
      classTeacherId: "none",
      copySubjects: true,
    },
  });
  const selectedDepartment = form.watch("departmentId");
  const usesSections = form.watch("usesSections");

  // Copy subjects from the department's last class that has sections this year.
  const copySource = classes
    .filter(
      (item) => item.departmentId === selectedDepartment && item.sections.length
    )
    .at(-1);
  const copyCount = copySource
    ? (subjects.data?.items ?? []).filter((subject) =>
        subject.class_level_ids.includes(copySource.id)
      ).length
    : 0;

  const busy = new Set(
    classes.flatMap((item) =>
      item.sections.map((section) => section.class_teacher_profile_id)
    )
  );
  const teacherOptions = [
    { value: "none", label: "Choose later" },
    ...teachers
      .filter((teacher) => !busy.has(teacher.id))
      .map((teacher) => ({ value: teacher.id, label: teacher.name })),
  ];

  const save = useSchoolMutation({
    mutationFn: async (values: ClassValues) => {
      if (!year) throw new Error("No current academic year");
      const level = await createClassLevel({
        code: codeFrom(
          values.name,
          classes.map((item) => item.code)
        ),
        name: values.name,
        sort_order: Math.max(-1, ...classes.map((item) => item.sortOrder)) + 1,
        department_id: values.departmentId,
        seats_per_section: Number(values.seats),
        uses_sections: values.usesSections,
      });
      if (values.copySubjects && copySource) {
        const source = await listClassLevelSubjects(copySource.id);
        if (source.items.length) {
          await replaceClassLevelSubjects(
            level.id,
            source.items.map(({ subject_id, is_required }) => ({
              subject_id,
              is_required,
            }))
          );
        }
      }
      const teacherId =
        values.classTeacherId === "none" ? null : values.classTeacherId;
      const names = values.usesSections
        ? values.sections
        : [DEFAULT_SECTION_NAME];
      const sections = await Promise.all(
        names.map((name) =>
          createSection({
            academic_year_id: year.id,
            class_level_id: level.id,
            name,
            class_teacher_profile_id: teacherId,
          })
        )
      );
      return {
        name: values.name,
        sections: values.usesSections ? sections.length : 0,
      };
    },
    invalidate: [
      schoolKeys.classLevels,
      schoolKeys.sections(year?.id),
      schoolKeys.subjects,
    ],
    success: ({ name, sections }) =>
      sections
        ? `${name} was added with ${sections} section${sections === 1 ? "" : "s"}`
        : `${name} was added`,
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form, { seats_per_section: "seats" });
      return true;
    },
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Add class"
      description={
        usesSections
          ? `Sections share the class’s subjects. Students get rolls per section${year ? ` · sections are for ${year.name}` : ""}.`
          : "Students share one roll list and the class’s subjects."
      }
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={save.isPending || !year}>
            {save.isPending ? "Adding…" : "Add class"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormSelectField<ClassValues>
              name="departmentId"
              label="Department"
              placeholder="Choose"
              options={departments.map((dept) => ({
                value: dept.id,
                label: dept.name,
              }))}
            />
            <FormTextField<ClassValues>
              name="name"
              label="Class name"
              placeholder="e.g. Class 8 · Science"
            />
          </div>

          <FormField
            control={form.control}
            name="usesSections"
            render={({ field }) => (
              <label className="flex items-start justify-between gap-4 rounded-lg border p-3">
                <span className="grid gap-0.5">
                  <span className="text-sm font-medium">
                    Split into sections
                  </span>
                  <span className="text-muted-foreground text-xs">
                    Turn off when every student shares one room, roll list and
                    subjects.
                  </span>
                </span>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </label>
            )}
          />

          {usesSections && (
            <FormField
              control={form.control}
              name="sections"
              render={({ field }) => (
                <FormItem>
                  <FieldLabel label="Sections" />
                  <SectionNamesInput
                    value={field.value}
                    onChange={field.onChange}
                  />
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <FormTextField<ClassValues>
              name="seats"
              label={usesSections ? "Seats per section" : "Seats"}
              inputMode="numeric"
              description="Used for admission limits"
            />
            <FormSelectField<ClassValues>
              name="classTeacherId"
              label="Class teacher"
              options={teacherOptions}
              description={
                usesSections
                  ? "Set for every section; change a section later."
                  : undefined
              }
            />
          </div>

          {copySource && (
            <FormField
              control={form.control}
              name="copySubjects"
              render={({ field }) => (
                <CheckboxField
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label={`Copy subjects from ${copySource.name}`}
                  description={`${copyCount} subjects${usesSections ? ", copied to every new section" : ""}`}
                />
              )}
            />
          )}
        </div>
      </FormProvider>
    </DialogShell>
  );
}
