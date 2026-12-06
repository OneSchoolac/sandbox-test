import { reportError } from "@/api/errors";
import { isApiError } from "@/api/services/identityService";
import { platformKeys, usePlatformMutation } from "@/api/hooks/usePlatform";
import * as api from "@/api/services/platformService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextareaField } from "@/components/FormFields/FormTextareaField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconUpload, IconX } from "@tabler/icons-react";
import { useId, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";

const MAX_MB = 10;
const ACCEPT = "application/pdf,image/png,image/jpeg";

const categoryOptions = [
  { value: "registration", label: "Registration" },
  { value: "legal", label: "Legal" },
  { value: "tax", label: "Tax" },
  { value: "agreement", label: "Agreement" },
  { value: "financial", label: "Financial" },
  { value: "other", label: "Other" },
];

const uploadSchema = z.object({
  category: z.string().min(1, "Choose a type"),
  name: z.string().trim().min(2, "Name the document, e.g. Trade License"),
  expiresOn: z.string(),
});

type UploadValues = z.infer<typeof uploadSchema>;

type Props = {
  instituteId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Upload, then attach (docs/adr/0005). The Owner's own uploads count as verified. */
export function UploadDocumentDialog({ instituteId, open, onOpenChange }: Props) {
  const fileId = useId();
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState<string>();
  const form = useForm<UploadValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: { category: "", name: "", expiresOn: "" },
  });

  const upload = usePlatformMutation({
    mutationFn: async (values: UploadValues) => {
      const stored = await api.uploadFile(file!, "institute_document", instituteId);
      return api.addDocument(instituteId, {
        file_id: stored.id,
        category: values.category,
        name: values.name,
        expires_on: values.expiresOn || null,
      });
    },
    invalidate: () => [platformKeys.documents(instituteId), platformKeys.instituteKpis],
    success: (_, values) => `${values.name} uploaded`,
    onError: (err) => {
      // File problems (type, size) belong under the file picker.
      if (isApiError(err) && err.fields?.file) {
        setFileError(err.fields.file);
        return true;
      }
      reportError(err, form, { expires_on: "expiresOn" });
      return true;
    },
    onSuccess: () => onOpenChange(false),
  });

  const pick = (picked: File | undefined) => {
    setFileError(undefined);
    if (!picked) return;
    if (!/^(application\/pdf|image\/(png|jpe?g))$/.test(picked.type)) {
      setFileError("Attach a PDF, PNG or JPEG");
      return;
    }
    if (picked.size > MAX_MB * 1024 * 1024) {
      setFileError(`Must be ${MAX_MB} MB or smaller`);
      return;
    }
    setFile(picked);
    if (!form.getValues("name")) {
      form.setValue("name", picked.name.replace(/\.[^.]+$/, ""));
    }
  };

  const onSubmit = (values: UploadValues) => {
    if (!file) {
      setFileError("Choose the file to upload");
      return;
    }
    upload.mutate(values);
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      icon={IconUpload}
      title="Upload document"
      description="PDF, PNG or JPEG, up to 10 MB."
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
          <Button type="submit" size="lg" disabled={upload.isPending}>
            {upload.isPending ? "Uploading…" : "Upload"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <div className="grid gap-2">
            <Label htmlFor={fileId}>File</Label>
            <Input
              id={fileId}
              type="file"
              accept={ACCEPT}
              aria-invalid={!!fileError}
              onChange={(event) => pick(event.target.files?.[0])}
            />
            {fileError && (
              <p className="text-destructive text-sm">{fileError}</p>
            )}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormSelectField<UploadValues>
              name="category"
              label="Type"
              placeholder="Choose type"
              options={categoryOptions}
            />
            <FormTextField<UploadValues>
              name="expiresOn"
              label="Expires on"
              type="date"
              description="Leave empty if it never expires."
            />
          </div>
          <FormTextField<UploadValues> name="name" label="Document name" />
        </div>
      </FormProvider>
    </DialogShell>
  );
}

const rejectSchema = z.object({
  note: z.string().trim().min(3, "Say why, so the institute can fix it"),
});

type RejectValues = z.infer<typeof rejectSchema>;

export function RejectDocumentDialog({
  instituteId,
  document,
  open,
  onOpenChange,
}: Props & { document: api.ApiDocument }) {
  const form = useForm<RejectValues>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { note: "" },
  });
  const reject = usePlatformMutation({
    mutationFn: (values: RejectValues) =>
      api.reviewDocument(instituteId, document.id, {
        status: "rejected",
        note: values.note,
      }),
    invalidate: () => [platformKeys.documents(instituteId)],
    success: () => `${document.name} rejected`,
    onError: (err) => {
      reportError(err, form);
      return true;
    },
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconX}
      iconTone="danger"
      title={`Reject ${document.name}?`}
      onSubmit={form.handleSubmit((values) => reject.mutate(values))}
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
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            disabled={reject.isPending}
          >
            {reject.isPending ? "Rejecting…" : "Reject"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <FormTextareaField<RejectValues> name="note" label="Reason" />
      </FormProvider>
    </DialogShell>
  );
}

