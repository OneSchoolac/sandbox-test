import { reportError } from "@/api/errors";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextareaField } from "@/components/FormFields/FormTextareaField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { useInstitute, useUpdateInstitute } from "../store";
import type { DialogStateProps } from "./context";
import { LogoPicker, type Logo } from "./LogoFields";
import {
  divisionOptions,
  instituteDetailsShape,
  instituteTypeOptions,
  mobileSchema,
  optionalMobileSchema,
} from "./schemas";

const editSchema = z.object({
  ...instituteDetailsShape,
  principal: z.string().trim().min(3, "Enter the principal’s name"),
  principalPhone: optionalMobileSchema,
  phone: mobileSchema,
  email: z
    .string()
    .trim()
    .email("Enter the institute’s email")
    .or(z.literal("")),
  note: z.string().trim().max(1000, "Keep the note under 1,000 characters"),
});

type EditValues = z.infer<typeof editSchema>;

/** API field → form field, for server-side field errors. */
const fieldMap = {
  principal_name: "principal",
  principal_phone: "principalPhone",
} as const;

// Figma 01.10 / 01.1.06 · Edit institute info.
export function EditInfoDialog({
  instituteId,
  open,
  onOpenChange,
}: DialogStateProps & { instituteId: string }) {
  const { record } = useInstitute(instituteId);
  const update = useUpdateInstitute(instituteId);
  const [logo, setLogo] = useState<Logo | undefined>(
    record?.profile.logoUrl && record.profile.logoFileId
      ? { url: record.profile.logoUrl, fileId: record.profile.logoFileId }
      : undefined
  );

  const form = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: record && {
      name: record.institute.name,
      eiin: record.institute.eiin,
      type: record.profile.type,
      division: record.institute.division,
      district: record.institute.district,
      address: record.profile.address,
      principal: record.profile.principal,
      principalPhone: record.profile.principalPhone ?? "",
      phone: record.profile.phone,
      email: record.profile.email ?? "",
      note: record.profile.note ?? "",
    },
  });

  if (!record) return null;
  const { institute } = record;

  const onSubmit = (values: EditValues) =>
    update.mutate(
      {
        name: values.name,
        eiin: values.eiin,
        type: values.type,
        division: values.division,
        district: values.district,
        address: values.address,
        principal_name: values.principal,
        principal_phone: values.principalPhone || null,
        phone: values.phone,
        email: values.email || null,
        note: values.note || null,
        logo_file_id: logo?.fileId ?? null,
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err) => reportError(err, form, fieldMap),
      }
    );

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Edit institute info"
      description={`${institute.name} · EIIN ${institute.eiin || "not set"}`}
      onSubmit={form.handleSubmit(onSubmit)}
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
          <Button type="submit" size="lg" disabled={update.isPending}>
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <LogoPicker
            value={logo?.url}
            onChange={setLogo}
            instituteId={instituteId}
            initials={institute.initials}
            tone={institute.avatarTone}
          />
          <FormTextField<EditValues> name="name" label="Institute name" />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormTextField<EditValues>
              name="eiin"
              label="EIIN number"
              maxLength={6}
              type="text"
            />
            <FormSelectField<EditValues>
              name="type"
              label="Institute type"
              options={instituteTypeOptions}
            />
            <FormSelectField<EditValues>
              name="division"
              label="Division"
              options={divisionOptions}
            />
            <FormTextField<EditValues> name="district" label="District" />
          </div>
          <FormTextField<EditValues> name="address" label="Address" />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormTextField<EditValues>
              name="phone"
              label="Institute phone"
              type="tel"
              prefix="+880"
            />
            <FormTextField<EditValues>
              name="email"
              label="Institute email"
              type="email"
            />
            <FormTextField<EditValues>
              name="principal"
              label="Principal’s name"
            />
            <FormTextField<EditValues>
              name="principalPhone"
              label="Principal’s mobile"
              type="tel"
              prefix="+880"
            />
          </div>
          <FormTextareaField<EditValues>
            name="note"
            label="Internal note"
            maxLength={1000}
            description="Only Owners see this."
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
