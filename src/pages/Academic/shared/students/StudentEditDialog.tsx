import { reportError } from "@/api/errors";
import { schoolKeys, useNumberGuidance, useSchoolMutation } from "@/api/hooks/useSchool";
import {
  updateStudent,
  uploadStudentFile,
  type ApiStudent,
  type StudentIdentity,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { NumberGuidance } from "@/components/NumberGuidance";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { fullName, splitName } from "../school";
import { studentEditSchema, type StudentEditValues } from "../schema";
import { PersonalFields, PhotoPicker } from "./StudentFields";

const fieldMap = {
  given_name: "name",
  family_name: "name",
  date_of_birth: "dob",
  birth_registration_number: "birthReg",
  admission_number: "admissionNumber",
} as const;

type StudentEditDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: ApiStudent;
  photoUrl?: string | null;
};

// A02.01 "Edit details" → PATCH /students/{id}. Class, section and roll are
// yearly placements (promotion flow); guardian contacts are added separately.
export function StudentEditDialog({
  open,
  onOpenChange,
  student,
  photoUrl,
}: StudentEditDialogProps) {
  const [photo, setPhoto] = useState<File>();
  const guidance = useNumberGuidance();
  const form = useForm<StudentEditValues>({
    resolver: zodResolver(studentEditSchema),
    mode: "onTouched",
    defaultValues: {
      name: fullName(student),
      admissionNumber: student.admission_number ?? "",
      nameBn: [student.given_name_bn, student.family_name_bn]
        .filter(Boolean)
        .join(" "),
      dob: student.date_of_birth ?? "",
      gender: student.gender ?? "",
      birthReg: student.birth_registration_number ?? "",
      bloodGroup: student.blood_group ?? "",
      religion: student.religion ?? "",
    },
  });

  const save = useSchoolMutation({
    mutationFn: async (values: StudentEditValues) => {
      const photoFile = photo
        ? await uploadStudentFile(photo, "student_photo")
        : null;
      const name = splitName(values.name);
      const nameBn = splitName(values.nameBn);
      const body: Partial<StudentIdentity> = {
        admission_number: values.admissionNumber.trim() || null,
        given_name: name.given,
        family_name: name.family,
        given_name_bn: nameBn.given || null,
        family_name_bn: nameBn.family,
        date_of_birth: values.dob || null,
        gender: (values.gender || null) as StudentIdentity["gender"],
        birth_registration_number: values.birthReg || null,
        blood_group: values.bloodGroup || null,
        religion: (values.religion || null) as StudentIdentity["religion"],
      };
      if (photoFile) body.photo_file_id = photoFile.id;
      return updateStudent(student.id, body);
    },
    invalidate: [schoolKeys.students, ["school", "number-guidance"]],
    success: (saved) => `${fullName(saved)}’s details were saved`,
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form, fieldMap);
      return true;
    },
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Edit student"
      description={`${fullName(student)}${student.admission_number ? ` · ID ${student.admission_number}` : ""}`}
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
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <PhotoPicker file={photo} currentUrl={photoUrl} onChange={setPhoto} />
          <PersonalFields required={false} />
          <div className="grid gap-2">
            <FormTextField<StudentEditValues> name="admissionNumber" label="Admission number" placeholder="Optional" maxLength={80} />
            <NumberGuidance kind="admission" data={guidance.data} loading={guidance.isPending} error={guidance.isError} />
          </div>
        </div>
      </FormProvider>
    </DialogShell>
  );
}
