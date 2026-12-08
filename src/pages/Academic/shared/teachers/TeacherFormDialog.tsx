import { reportError } from "@/api/errors";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import {
  attachTeacherDocument,
  createTeacher,
  setClassTeacher,
  uploadSchoolFile,
} from "@/api/services/schoolService";
import { CheckboxField } from "@/components/CheckboxField";
import { ChipGroup } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormItem from "@/components/common/Form/FormItem";
import FormMessage from "@/components/common/Form/FormMessage";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FieldLabel, FormTextField } from "@/components/FormFields/FormTextField";
import { Stepper } from "@/components/Stepper";
import { toneSurfaceClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconArrowRight, IconChevronLeft, IconCircleCheck, IconUpload } from "@tabler/icons-react";
import { format } from "date-fns";
import { useState } from "react";
import { FormProvider, useForm, type FieldPath } from "react-hook-form";
import { toast } from "react-toastify";
import { localPhone, sectionTitle, type ClassStructure } from "../school";
import { teacherSchema, type TeacherValues } from "../schema";
import { designations } from "../utils";

const steps: { label: string; fields: FieldPath<TeacherValues>[] }[] = [
  {
    label: "Personal & job",
    fields: ["employeeNumber", "name", "nameBn", "gender", "nid", "mobile", "email", "designation", "joined", "departmentIds"],
  },
  { label: "Documents & duties", fields: ["classTeacherOf"] },
];

const documentSlots = ["CV", "Certificates", "NID copy"] as const;
type DocumentSlot = (typeof documentSlots)[number];

const genderOptions = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
];

const fieldMap = {
  employee_number: "employeeNumber",
  name_bn: "nameBn",
  national_id: "nid",
  phone: "mobile",
  joined_on: "joined",
  department_ids: "departmentIds",
} as const;

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">{children}</p>
  );
}

/** Upload tile: dashed until a file is picked, then green with the file name. */
function DocumentTile({
  label,
  file,
  onPick,
}: {
  label: DocumentSlot;
  file?: File;
  onPick: (file: File) => void;
}) {
  return (
    <label
      className={cn(
        "focus-within:ring-ring/50 flex cursor-pointer flex-col items-center gap-1 rounded-lg border px-3 py-4 text-center focus-within:ring-[3px]",
        file ? toneSurfaceClass.success : "border-ring/30 bg-ring/5 border-dashed"
      )}
    >
      {file ? (
        <IconCircleCheck className={cn("size-5", toneTextClass.success)} />
      ) : (
        <IconUpload className="text-ring size-5" />
      )}
      <span className={cn("text-sm font-semibold", file ? toneTextClass.success : "text-ring")}>
        {label}
      </span>
      <span className="text-muted-foreground max-w-full truncate text-xs">{file?.name ?? "Upload"}</span>
      <input
        type="file"
        accept=".pdf,image/png,image/jpeg"
        className="sr-only"
        onChange={(event) => {
          const picked = event.target.files?.[0];
          if (picked) onPick(picked);
        }}
      />
    </label>
  );
}

type TeacherFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  structure: ClassStructure;
  /** Seats left on the plan; null when the plan has no limit. */
  freeSeats: number | null;
  /** Suggested employee ID. */
  nextEmployeeNumber: string;
};

// Figma A03.02 / A03.02a · Add teacher → POST /teachers, then documents
// (POST /files/school + /teachers/{id}/documents) and class-teacher duty.
export function TeacherFormDialog({
  open,
  onOpenChange,
  structure,
  freeSeats,
  nextEmployeeNumber,
}: TeacherFormDialogProps) {
  const { departments, classes, year, teacherName } = structure;
  const [step, setStep] = useState(0);
  const [documents, setDocuments] = useState<Partial<Record<DocumentSlot, File>>>({});

  const form = useForm<TeacherValues>({
    resolver: zodResolver(teacherSchema),
    mode: "onTouched",
    defaultValues: {
      employeeNumber: nextEmployeeNumber,
      name: "",
      nameBn: "",
      gender: "",
      nid: "",
      mobile: "",
      email: "",
      designation: "Assistant Teacher",
      joined: "",
      departmentIds: [],
      classTeacherOf: "none",
      createLogin: true,
    },
  });

  const sectionOptions = [
    { value: "none", label: "None for now" },
    ...classes.flatMap((item) =>
      item.sections.map((section) => {
        const current = teacherName(section.class_teacher_profile_id);
        const label = sectionTitle(item.name, section.name);
        return { value: section.id, label: current ? `${label} (now: ${current})` : label };
      })
    ),
  ];

  const save = useSchoolMutation({
    mutationFn: async (values: TeacherValues) => {
      const created = await createTeacher({
        employee_number: values.employeeNumber,
        name: values.name,
        name_bn: values.nameBn || null,
        gender: values.gender as "male" | "female" | "other",
        national_id: values.nid,
        designation: values.designation,
        joined_on: values.joined,
        department_ids: values.departmentIds,
        create_login: values.createLogin,
        email: values.email || null,
        phone: localPhone(values.mobile),
        send_link: true,
      });
      // The profile exists now; later steps report their own failures.
      const problems: string[] = [];
      for (const slot of documentSlots) {
        const file = documents[slot];
        if (!file) continue;
        try {
          const uploaded = await uploadSchoolFile(file);
          await attachTeacherDocument(created.teacher.id, { file_id: uploaded.id, title: slot, detail: file.name });
        } catch {
          problems.push(slot);
        }
      }
      if (values.classTeacherOf !== "none") {
        try {
          await setClassTeacher(values.classTeacherOf, created.teacher.id, format(new Date(), "yyyy-MM-dd"));
        } catch {
          problems.push("class-teacher duty");
        }
      }
      return { created, problems };
    },
    invalidate: [schoolKeys.teachers, schoolKeys.sections(year?.id)],
    success: ({ created }) =>
      `${created.teacher.name} was added${created.account ? " · sign-in link sent" : ""}`,
    onSuccess: ({ problems }) => {
      if (problems.length) {
        toast.warn(`Saved, but these didn’t go through: ${problems.join(", ")}. Add them from the profile.`);
      }
      onOpenChange(false);
    },
    onError: (err) => {
      reportError(err, form, fieldMap);
      const errored = Object.keys(form.formState.errors);
      const target = steps.findIndex((item) => item.fields.some((field) => errored.includes(field)));
      if (target >= 0) setStep(target);
      return true;
    },
  });

  const next = async () => {
    if (await form.trigger(steps[step].fields, { shouldFocus: true })) {
      setStep((current) => current + 1);
    }
  };

  const isLast = step === steps.length - 1;
  const seatsFull = freeSeats !== null && freeSeats <= 0;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Add teacher"
      description={`${freeSeats === null ? "" : `Uses 1 of your ${freeSeats} free teacher seats. `}Fields with * are required.`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!isLast) {
          void next();
          return;
        }
        void form.handleSubmit(
          (values) => save.mutate(values),
          // e.g. "login needs an email": show the step that has the field.
          (errors) => {
            const errored = Object.keys(errors);
            const target = steps.findIndex((item) => item.fields.some((field) => errored.includes(field)));
            if (target >= 0) setStep(target);
          }
        )();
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
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={seatsFull || save.isPending}>
            {isLast ? (
              save.isPending ? "Saving…" : "Save teacher"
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
              <SectionHeading>Personal</SectionHeading>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormTextField<TeacherValues> name="name" label="Full name (English)" required placeholder="e.g. Rahima Khatun" />
                <FormTextField<TeacherValues> name="nameBn" label="Full name (Bangla)" placeholder="যেমন: রহিমা খাতুন" />
                <FormSelectField<TeacherValues> name="gender" label="Gender" required placeholder="Choose" options={genderOptions} />
                <FormTextField<TeacherValues> name="nid" label="NID number" required inputMode="numeric" maxLength={17} placeholder="10 or 17 digits" />
                <FormTextField<TeacherValues> name="mobile" label="Mobile" required type="tel" prefix="+880" placeholder="1XXX-XXXXXX" />
                <FormTextField<TeacherValues> name="email" label="Email" type="email" placeholder="name@example.com" />
              </div>

              <SectionHeading>Job</SectionHeading>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormSelectField<TeacherValues>
                  name="designation"
                  label="Designation"
                  required
                  options={designations.map((value) => ({ value, label: value }))}
                />
                <FormTextField<TeacherValues> name="joined" label="Joining date" required type="date" />
                {/* Not in the frame; the API needs a unique employee ID. */}
                <FormTextField<TeacherValues> name="employeeNumber" label="Employee ID" required maxLength={40} />
              </div>
              <FormField
                control={form.control}
                name="departmentIds"
                render={({ field }) => (
                  <FormItem>
                    <FieldLabel label="Departments they teach in" required />
                    {departments.length ? (
                      <ChipGroup
                        type="multiple"
                        aria-label="Departments they teach in"
                        value={field.value}
                        onValueChange={field.onChange}
                        options={departments.map((dept) => ({ value: dept.id, label: dept.name }))}
                      />
                    ) : (
                      <p className="text-muted-foreground text-sm">
                        No departments yet. Add them in Classes & Subjects.
                      </p>
                    )}
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
            </>
          )}

          {step === 1 && (
            <>
              <SectionHeading>Documents</SectionHeading>
              <div className="grid gap-3 sm:grid-cols-3">
                {documentSlots.map((slot) => (
                  <DocumentTile
                    key={slot}
                    label={slot}
                    file={documents[slot]}
                    onPick={(file) => setDocuments((current) => ({ ...current, [slot]: file }))}
                  />
                ))}
              </div>

              <SectionHeading>Duties & account</SectionHeading>
              <FormSelectField<TeacherValues>
                name="classTeacherOf"
                label="Class teacher of"
                options={sectionOptions}
                description="Starts today. You can also set this later from the teacher’s profile."
              />
              <FormField
                control={form.control}
                name="createLogin"
                render={({ field }) => (
                  <CheckboxField
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Create a teacher login"
                    description={
                      form.getValues("email")
                        ? `Sign-in link goes to ${form.getValues("email")} · same password rules as all users`
                        : "Needs the email from step 1 · you can add a login later from the profile"
                    }
                  />
                )}
              />
            </>
          )}
        </div>
      </FormProvider>
    </DialogShell>
  );
}
