import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextareaField } from "@/components/FormFields/FormTextareaField";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconPower } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { reportError } from "@/api/errors";
import type { SuspendReason } from "@/api/services/platformService";
import { useInstitute, useSendNotice, useSuspendInstitute } from "../store";
import type { DialogStateProps } from "./context";

// "Payment overdue" and "Other reason" are in the design; the middle two are
// placeholders until product confirms the list.
const reasonOptions = [
  { value: "overdue", label: "Payment overdue" },
  { value: "requested", label: "Requested by the institute" },
  { value: "contract_ended", label: "Contract ended" },
  { value: "other", label: "Other reason" },
];

const turnOffSchema = z
  .object({
    reason: z.string().min(1, "Choose a reason"),
    details: z.string().trim(),
  })
  .superRefine((values, ctx) => {
    if (values.reason === "other" && !values.details) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["details"],
        message: "Write the reason to turn this subscription off",
      });
    }
  });

type TurnOffValues = z.infer<typeof turnOffSchema>;

const n = new Intl.NumberFormat("en-US").format;

// Figma 01.14 / 01.1.09 / 01.1.09a · Turn off subscription?
export function TurnOffDialog({
  instituteId,
  open,
  onOpenChange,
}: DialogStateProps & { instituteId: string }) {
  const { record } = useInstitute(instituteId);
  const suspend = useSuspendInstitute(instituteId);
  const sendNotice = useSendNotice();
  const [notify, setNotify] = useState(true);
  const form = useForm<TurnOffValues>({
    resolver: zodResolver(turnOffSchema),
    defaultValues: { reason: "overdue", details: "" },
  });

  if (!record) return null;
  const { institute } = record;
  const users = (institute.students ?? 0) + institute.teachers + institute.staff;
  const isOther = form.watch("reason") === "other";

  const onSubmit = (values: TurnOffValues) =>
    suspend.mutate(
      {
        reason: values.reason as SuspendReason,
        note: values.details || undefined,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          if (notify) {
            sendNotice.mutate({
              institute_ids: [instituteId],
              kind: "general",
              channels: ["email"],
              recipients: ["principal", "admin"],
              subject: "Your OneSchool subscription is paused",
              body:
                `The OneSchool subscription for ${institute.name} has been turned off. ` +
                "Your data is kept and comes back as soon as it is turned on again. " +
                "Reply to this email or call OneSchool support to sort it out.",
            });
          }
        },
        onError: (err) => reportError(err, form, { note: "details" }),
      }
    );

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconPower}
      iconTone="danger"
      title="Turn off subscription?"
      description={`All ${n(users)} accounts at ${institute.name} lose access right away. Their data is kept and comes back when you turn it on again.`}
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
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            disabled={suspend.isPending}
          >
            {suspend.isPending ? "Turning off…" : "Turn off"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <FormSelectField<TurnOffValues>
            name="reason"
            label="Reason"
            options={reasonOptions}
          />
          <FormTextareaField<TurnOffValues>
            name="details"
            label={isOther ? "Write your reason" : "Custom reason (optional)"}
            required={isOther}
            description={
              isOther
                ? "Required — please tell us the specific reason"
                : undefined
            }
          />
          <CheckboxField
            checked={notify}
            onCheckedChange={setNotify}
            label="Email the principal and admin about this"
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
