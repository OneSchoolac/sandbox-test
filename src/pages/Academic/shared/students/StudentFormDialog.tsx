import { reportError } from "@/api/errors";
import {
  schoolKeys,
  useSchoolMutation,
  useNumberGuidance,
} from "@/api/hooks/useSchool";
import { createStudent, uploadStudentFile, type Religion } from "@/api/services/schoolService";
import { CheckboxField } from "@/components/CheckboxField";
import { NumberGuidance } from "@/components/NumberGuidance";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { Stepper } from "@/components/Stepper";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconArrowRight, IconChevronLeft } from "@tabler/icons-react";
import { format } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm, type FieldPath } from "react-hook-form";
import { localPhone, splitName, type ClassStructure } from "../school";
import { studentCreateSchema, type StudentValues } from "../schema";
import { PersonalFields, PhotoPicker, SectionHeading } from "./StudentFields";

const steps: { label: string; fields: FieldPath<StudentValues>[] }[] = [
  {
    label: "Student info",
    fields: ["name", "nameBn", "dob", "gender", "birthReg", "bloodGroup", "religion"],
  },
  {
    label: "Guardian & account",
    fields: [
      "classId",
      "admissionNumber",
      "section",
      "group",
      "roll",
      "guardianName",
      "relation",
      "mobile",
      "email",
      "accountEmail",
    ],
  },
];

const relationOptions = [
  "Father",
  "Mother",
  "Brother",
  "Sister",
  "Uncle",
  "Other",
].map((label) => ({ value: label.toLowerCase(), label }));

/** API field → form field, for server-side validation errors. */
const fieldMap = {
  given_name: "name",
  family_name: "name",
  date_of_birth: "dob",
  birth_registration_number: "birthReg",
  "enrollment.roll_number": "roll",
  admission_number: "admissionNumber",
  "enrollment.class_section_id": "section",
  "guardian.name": "guardianName",
  "guardian.phone": "mobile",
  "guardian.email": "email",
  account_email: "accountEmail",
} as const;

type StudentFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  structure: ClassStructure;
  /** Pre-select a class (the list's class filter). */
  defaultClassId?: string;
};

// Figma A02.02 / A02.02a · Add student (2 steps) → POST /students.
export function StudentFormDialog({
  open,
  onOpenChange,
  structure,
  defaultClassId,
}: StudentFormDialogProps) {
  const { year, departments } = structure;
  // Only classes with sections this year can take a student.
  const classes = useMemo(
    () => structure.classes.filter((item) => item.sections.length),
    [structure.classes]
  );
  const [step, setStep] = useState(0);
  const [photo, setPhoto] = useState<File>();

  const groupsOf = (classId: string) =>
    departments.find(
      (dept) =>
        dept.id === classes.find((item) => item.id === classId)?.departmentId
    )?.groups ?? [];

  const blank = (classId = defaultClassId ?? ""): StudentValues => ({
    name: "",
    nameBn: "",
    dob: "",
    gender: "",
    birthReg: "",
    bloodGroup: "",
    religion: "",
    classId,
    admissionNumber: "",
    section: classes.find((item) => item.id === classId)?.sections[0]?.id ?? "",
    group: groupsOf(classId)[0] ?? "",
    roll: "",
    guardianName: "",
    relation: "father",
    mobile: "",
    email: "",
    createAccount: false,
    accountEmail: "",
  });

  const form = useForm<StudentValues>({
    resolver: zodResolver(studentCreateSchema),
    mode: "onTouched",
    defaultValues: blank(),
  });

  // Picking a class resets its section and group.
  useEffect(() => {
    const subscription = form.watch((values, { name }) => {
      if (name !== "classId" || !values.classId) return;
      const schoolClass = classes.find((item) => item.id === values.classId);
      const department = departments.find(
        (dept) => dept.id === schoolClass?.departmentId
      );
      form.setValue("section", schoolClass?.sections[0]?.id ?? "");
      form.setValue("group", department?.groups[0] ?? "");
    });
    return () => subscription.unsubscribe();
  }, [form, classes, departments]);

  const [classId, sectionId, createAccount] = form.watch([
    "classId",
    "section",
    "createAccount",
  ]);
  const schoolClass = classes.find((item) => item.id === classId);
  const groups = groupsOf(classId);

  const guidance = useNumberGuidance(sectionId || undefined);
  const freeRoll = sectionId ? guidance.data?.suggested_roll_number ?? null : null;

  const save = useSchoolMutation({
    mutationFn: async ({
      values,
    }: {
      values: StudentValues;
      addAnother: boolean;
    }) => {
      if (!year) throw new Error("No current academic year");
      const photoFile = photo
        ? await uploadStudentFile(photo, "student_photo")
        : null;
      const name = splitName(values.name);
      const nameBn = splitName(values.nameBn);
      return createStudent({
        admission_number: values.admissionNumber.trim() || null,
        given_name: name.given,
        family_name: name.family,
        given_name_bn: nameBn.given || null,
        family_name_bn: nameBn.family,
        date_of_birth: values.dob,
        gender: values.gender as "male" | "female" | "other",
        birth_registration_number: values.birthReg,
        blood_group: values.bloodGroup || null,
        religion: (values.religion || null) as Religion | null,
        photo_file_id: photoFile?.id ?? null,
        admitted_on: format(new Date(), "yyyy-MM-dd"),
        enrollment: {
          academic_year_id: year.id,
          class_section_id: values.section,
          roll_number: values.roll ? Number(values.roll) : freeRoll,
          group_name: values.group || null,
        },
        guardian: {
          name: values.guardianName,
          relation: values.relation,
          phone: localPhone(values.mobile),
          email: values.email || null,
        },
        create_account: values.createAccount,
        account_email: values.createAccount ? values.accountEmail : null,
      });
    },
    invalidate: [schoolKeys.students, ["school", "number-guidance"]],
    success: ({ student, account }) =>
      `${student.given_name} was added${account ? " · sign-in link sent" : ""}`,
    onSuccess: (_, { values, addAnother }) => {
      if (!addAnother) {
        onOpenChange(false);
        return;
      }
      form.reset(blank(values.classId));
      setPhoto(undefined);
      setStep(0);
    },
    onError: (err) => {
      // Back to the step that shows the first field error, else a toast.
      reportError(err, form, fieldMap);
      const errored = Object.keys(form.formState.errors);
      const target = steps.findIndex((item) =>
        item.fields.some((field) => errored.includes(field))
      );
      if (target >= 0) setStep(target);
      return true;
    },
  });

  const next = async () => {
    if (await form.trigger(steps[step].fields, { shouldFocus: true })) {
      setStep((current) => current + 1);
    }
  };

  const submit = (addAnother: boolean) =>
    void form.handleSubmit((values) => save.mutate({ values, addAnother }))();

  const isLast = step === steps.length - 1;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Add student"
      description={`Fields with * are required. A student record is created when you save${year ? ` · ${year.name}` : ""}.`}
      onSubmit={(event) => {
        event.preventDefault();
        if (isLast) submit(false);
        else void next();
      }}
      footer={
        <>
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="sm:mr-auto"
              onClick={() => setStep((current) => current - 1)}
            >
              <IconChevronLeft />
              Back
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          {isLast && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={save.isPending}
              onClick={() => submit(true)}
            >
              Save & add another
            </Button>
          )}
          <Button
            type="submit"
            size="lg"
            disabled={save.isPending || (isLast && !year)}
          >
            {isLast ? (
              save.isPending ? (
                "Saving…"
              ) : (
                "Save student"
              )
            ) : (
              <>
                Next: {steps[1].label}
                <IconArrowRight />
              </>
            )}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <Stepper steps={steps.map((item) => item.label)} current={step} />

          {step === 0 && (
            <>
              <PhotoPicker file={photo} onChange={setPhoto} />
              <PersonalFields />
            </>
          )}

          {step === 1 && (
            <>
              <SectionHeading>Class</SectionHeading>
              {!classes.length && (
                <p className="text-muted-foreground bg-muted/40 rounded-lg px-4 py-3 text-sm">
                  No class has sections in {year?.name ?? "the current year"}{" "}
                  yet. Add them in Classes & Subjects first.
                </p>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="grid gap-2">
                  <FormTextField<StudentValues> name="admissionNumber" label="Admission number" placeholder="Optional" maxLength={80} />
                  <NumberGuidance kind="admission" data={guidance.data} loading={guidance.isPending} error={guidance.isError} />
                </div>
                <FormSelectField<StudentValues>
                  name="classId"
                  label="Class"
                  required
                  placeholder="Choose"
                  options={classes.map((item) => ({
                    value: item.id,
                    label: item.name,
                  }))}
                />
                <FormSelectField<StudentValues>
                  name="section"
                  label="Section"
                  required
                  placeholder="Choose"
                  options={(schoolClass?.sections ?? []).map((section) => ({
                    value: section.id,
                    label: section.name,
                  }))}
                />
                {groups.length > 1 ? (
                  <FormSelectField<StudentValues>
                    name="group"
                    label="Group"
                    options={groups.map((value) => ({ value, label: value }))}
                  />
                ) : (
                  <div className="grid content-start gap-2">
                    <p className="text-sm font-semibold">Group</p>
                    <p className="bg-muted/50 text-muted-foreground flex h-11 items-center rounded-md border px-3 text-sm">
                      {groups[0] ?? "No groups in this class"}
                    </p>
                  </div>
                )}
                <div className="grid gap-2">
                  <FormTextField<StudentValues>
                    name="roll"
                    label="Roll"
                    inputMode="numeric"
                    placeholder={freeRoll ? `Next free roll: ${freeRoll}` : "Choose a section first"}
                  />
                  {sectionId && <NumberGuidance kind="roll" data={guidance.data} loading={guidance.isPending} error={guidance.isError} />}
                </div>
              </div>

              <SectionHeading>Guardian</SectionHeading>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormTextField<StudentValues>
                  name="guardianName"
                  label="Guardian name"
                  required
                  placeholder="Full name"
                />
                <FormSelectField<StudentValues>
                  name="relation"
                  label="Relation"
                  options={relationOptions}
                />
                <FormTextField<StudentValues>
                  name="mobile"
                  label="Mobile"
                  required
                  type="tel"
                  prefix="+880"
                  placeholder="1XXX-XXXXXX"
                />
                <FormTextField<StudentValues>
                  name="email"
                  label="Email"
                  type="email"
                  placeholder="Optional"
                />
              </div>

              <SectionHeading>Accounts</SectionHeading>
              <FormField
                control={form.control}
                name="createAccount"
                render={({ field }) => (
                  <CheckboxField
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Create a student dashboard account"
                    description="We email a sign-in link to the address below."
                  />
                )}
              />
              {createAccount && (
                <FormTextField<StudentValues>
                  name="accountEmail"
                  label="Student sign-in email"
                  required
                  type="email"
                  placeholder="student@example.com"
                />
              )}
              <CheckboxField
                checked={false}
                onCheckedChange={() => undefined}
                disabled
                label="Create a guardian account"
                description="Guardian logins are linked from Administration › Users."
              />
            </>
          )}
        </div>
      </FormProvider>
    </DialogShell>
  );
}
