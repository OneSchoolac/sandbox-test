import Button from "@/components/common/Button";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { IconPhoto, IconUpload } from "@tabler/icons-react";
import { useEffect, useMemo, useRef } from "react";
import type { StudentValues } from "../schema";

type PersonalValues = Pick<
  StudentValues,
  "name" | "nameBn" | "dob" | "gender" | "birthReg" | "bloodGroup" | "religion"
>;

const genderOptions = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];
// Fills the class's religion subject (PRD 11).
const religionOptions = [
  { value: "islam", label: "Islam" },
  { value: "hinduism", label: "Hinduism" },
  { value: "buddhism", label: "Buddhism" },
  { value: "christianity", label: "Christianity" },
  { value: "other", label: "Other" },
];
const bloodGroupOptions = [
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
].map((value) => ({ value, label: value }));

export function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
      {children}
    </p>
  );
}

/** Passport photo picker; uploads happen on save. */
export function PhotoPicker({
  file,
  currentUrl,
  onChange,
}: {
  file?: File;
  /** The photo already on the record. */
  currentUrl?: string | null;
  onChange: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : undefined),
    [file]
  );
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );
  const shown = previewUrl ?? currentUrl ?? undefined;

  return (
    <div className="flex items-center gap-5">
      <span className="bg-muted text-muted-foreground flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dashed">
        {shown ? (
          <img src={shown} alt="" className="size-full object-cover" />
        ) : (
          <IconPhoto className="size-6" />
        )}
      </span>
      <div className="grid gap-1.5">
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() => input.current?.click()}
        >
          <IconUpload />
          {shown ? "Change photo" : "Upload photo"}
        </Button>
        <p className="text-muted-foreground text-xs">
          Passport size, JPG or PNG
        </p>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg"
          className="sr-only"
          tabIndex={-1}
          aria-label="Student photo"
          onChange={(event) => {
            const picked = event.target.files?.[0];
            if (picked) onChange(picked);
          }}
        />
      </div>
    </div>
  );
}

/** Step 1 "Personal" fields, shared by Add and Edit. */
export function PersonalFields({ required = true }: { required?: boolean }) {
  return (
    <>
      <SectionHeading>Personal</SectionHeading>
      <FormTextField<PersonalValues>
        name="name"
        label="Full name (English)"
        required
        placeholder="e.g. Arif Islam"
      />
      <FormTextField<PersonalValues>
        name="nameBn"
        label="Full name (Bangla)"
        placeholder="যেমন: আরিফ ইসলাম"
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormTextField<PersonalValues>
          name="dob"
          label="Date of birth"
          required={required}
          type="date"
        />
        <FormSelectField<PersonalValues>
          name="gender"
          label="Gender"
          required={required}
          placeholder="Choose"
          options={genderOptions}
        />
        <FormTextField<PersonalValues>
          name="birthReg"
          label="Birth registration no."
          required={required}
          inputMode="numeric"
          maxLength={17}
          placeholder="17 digits"
        />
        <FormSelectField<PersonalValues>
          name="bloodGroup"
          label="Blood group"
          placeholder="Choose"
          options={bloodGroupOptions}
        />
        <FormSelectField<PersonalValues>
          name="religion"
          label="Religion"
          placeholder="Choose"
          options={religionOptions}
        />
      </div>
    </>
  );
}
