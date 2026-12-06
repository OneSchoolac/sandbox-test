import { reportError } from "@/api/errors";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import {
  createDepartment,
  updateDepartment,
  type ApiDepartment,
  type DepartmentBody,
} from "@/api/services/schoolService";
import { ChipGroup } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormItem from "@/components/common/Form/FormItem";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FieldLabel, FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { codeFrom, type ClassStructure } from "../../shared/school";
import { groupOptions, levelOptions } from "../../shared/utils";
import { departmentSchema, type DepartmentValues } from "../schema";

type DepartmentDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  structure: ClassStructure;
  /** Edit this department; omit to add one. */
  department?: ApiDepartment;
};

// Figma A04.01 · Add department. Also "Edit" / "Change head" from a card's ⋯.
export function DepartmentDialog({
  open,
  onOpenChange,
  structure,
  department,
}: DepartmentDialogProps) {
  const form = useForm<DepartmentValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: department?.name ?? "",
      level: department?.level ?? "secondary",
      groups: department?.groups ?? [],
      headId: department?.head_teacher_profile_id ?? "none",
    },
  });
  const level = form.watch("level");

  const save = useSchoolMutation({
    mutationFn: (body: DepartmentBody) =>
      department
        ? updateDepartment(department.id, body)
        : createDepartment({
            ...body,
            code: codeFrom(body.name, structure.departments.map((item) => item.code)),
            sort_order: structure.departments.length,
          }),
    invalidate: [schoolKeys.departments],
    success: (saved) => (department ? `${saved.name} was updated` : `${saved.name} was added`),
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form, { head_teacher_profile_id: "headId" });
      return true;
    },
  });

  const headOptions = [
    { value: "none", label: "No head yet" },
    ...structure.teachers.map((teacher) => ({ value: teacher.id, label: teacher.name })),
  ];

  const submit = (values: DepartmentValues) =>
    save.mutate({
      name: values.name,
      level: values.level,
      // Primary classes are not split into groups.
      groups: values.level === "primary" ? [] : values.groups,
      head_teacher_profile_id: values.headId === "none" ? null : values.headId,
    });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={department ? "Edit department" : "Add department"}
      description="Departments group classes and teachers, for example “Secondary · Science”."
      onSubmit={form.handleSubmit(submit)}
      footer={
        <>
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Saving…" : department ? "Save changes" : "Add department"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <FormTextField<DepartmentValues>
            name="name"
            label="Department name"
            placeholder="e.g. Secondary · Vocational"
          />
          <FormSelectField<DepartmentValues> name="level" label="Level" options={levelOptions} />
          {level !== "primary" && (
            <FormField
              control={form.control}
              name="groups"
              render={({ field }) => (
                <FormItem>
                  <FieldLabel label="Groups in this department" />
                  <ChipGroup
                    type="multiple"
                    aria-label="Groups in this department"
                    value={field.value}
                    onValueChange={field.onChange}
                    options={groupOptions}
                  />
                </FormItem>
              )}
            />
          )}
          <FormSelectField<DepartmentValues>
            name="headId"
            label="Head of department"
            options={headOptions}
            description={
              structure.teachers.length
                ? undefined
                : "No active teachers yet. Add teachers first, then pick a head."
            }
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
