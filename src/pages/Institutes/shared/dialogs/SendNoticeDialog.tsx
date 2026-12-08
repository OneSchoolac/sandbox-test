import { CheckboxField } from "@/components/CheckboxField";
import { ChipGroup, type ChipOption } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormItem from "@/components/common/Form/FormItem";
import FormMessage from "@/components/common/Form/FormMessage";
import Tabs from "@/components/common/Tabs";
import TabsList from "@/components/common/Tabs/TabsList";
import TabsTrigger from "@/components/common/Tabs/TabsTrigger";
import { DialogShell } from "@/components/DialogShell";
import { FormTextareaField } from "@/components/FormFields/FormTextareaField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconCheck, IconSend } from "@tabler/icons-react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { reportError } from "@/api/errors";
import { useInstitute, useSendNotice } from "../store";
import type { DialogStateProps, NoticeType } from "./context";

const noticeSchema = z.object({
  recipients: z
    .array(z.enum(["principal", "admin"]))
    .min(1, "Pick at least one recipient"),
  type: z.enum(["reminder", "urgent", "general"]),
  channels: z.array(z.enum(["email", "sms"])).min(1, "Pick Email, SMS or both"),
  subject: z.string().trim().min(3, "Add a subject"),
  message: z
    .string()
    .trim()
    .min(10, "Write the message")
    .max(1000, "Keep the message under 1,000 characters"),
});

type NoticeValues = z.infer<typeof noticeSchema>;

const typeLabels: Record<NoticeType, string> = {
  reminder: "Payment reminder",
  urgent: "Urgent",
  general: "General",
};

const channelOptions: ChipOption<"email" | "sms">[] = [
  {
    value: "email",
    label: (
      <>
        <IconCheck className="size-3.5" /> Email
      </>
    ),
  },
  {
    value: "sms",
    label: (
      <>
        <IconCheck className="size-3.5" /> SMS
      </>
    ),
  },
];

// Figma 01.11 / 01.1.07 · Send notice.
export function SendNoticeDialog({
  instituteId,
  initialType = "reminder",
  open,
  onOpenChange,
}: DialogStateProps & { instituteId: string; initialType?: NoticeType }) {
  const { record } = useInstitute(instituteId);
  const sendNotice = useSendNotice();

  // Only the payment reminder has a template; the other types start blank.
  const templateFor = (type: NoticeType) =>
    type === "reminder" && record
      ? {
          subject: "Subscription payment reminder",
          message: `Dear Principal, the OneSchool subscription for ${record.institute.name} renews on ${record.institute.renewalDate}. Please pay by bKash, Nagad or bank transfer to keep every feature running.`,
        }
      : { subject: "", message: "" };

  const form = useForm<NoticeValues>({
    resolver: zodResolver(noticeSchema),
    defaultValues: {
      recipients: ["principal", "admin"],
      type: initialType,
      channels: ["email", "sms"],
      ...templateFor(initialType),
    },
  });

  if (!record) return null;
  const { institute, profile } = record;
  const channels = form.watch("channels");

  const changeType = (type: NoticeType) => {
    form.setValue("type", type);
    const { dirtyFields } = form.formState;
    if (!dirtyFields.subject && !dirtyFields.message) {
      const template = templateFor(type);
      form.resetField("subject", { defaultValue: template.subject });
      form.resetField("message", { defaultValue: template.message });
    }
  };

  const onSubmit = (values: NoticeValues) =>
    sendNotice.mutate(
      {
        institute_ids: [instituteId],
        kind: values.type,
        channels: values.channels,
        recipients: values.recipients,
        subject: values.subject,
        body: values.message,
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err) => reportError(err, form, { body: "message" }),
      }
    );

  const recipients = [
    {
      value: "principal" as const,
      label: `Principal · ${profile.principal || "not set"}`,
      detail:
        [
          profile.principalPhone || profile.phone
            ? `+880 ${profile.principalPhone || profile.phone}`
            : null,
          profile.email,
        ]
          .filter(Boolean)
          .join(" · ") || "No contact yet. Add one in Edit info.",
    },
    {
      value: "admin" as const,
      label: `Institute admin · ${profile.adminName || "not set"}`,
      detail: profile.adminEmail,
    },
  ];

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      icon={IconSend}
      title="Send notice"
      description={`To ${institute.name}`}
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
          <Button type="submit" size="lg" disabled={sendNotice.isPending}>
            <IconSend />
            {sendNotice.isPending ? "Sending…" : "Send notice"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <FormField
            control={form.control}
            name="recipients"
            render={({ field }) => (
              <FormItem className="gap-3">
                <span className="text-sm font-semibold">Recipients</span>
                {recipients.map((recipient) => (
                  <CheckboxField
                    key={recipient.value}
                    checked={field.value.includes(recipient.value)}
                    onCheckedChange={(checked) =>
                      field.onChange(
                        checked
                          ? [...field.value, recipient.value]
                          : field.value.filter(
                              (value) => value !== recipient.value
                            )
                      )
                    }
                    label={recipient.label}
                    description={recipient.detail}
                  />
                ))}
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />

          <div className="grid gap-2">
            <span className="text-sm font-semibold">Type</span>
            <Tabs
              value={form.watch("type")}
              onValueChange={(value) => changeType(value as NoticeType)}
            >
              <TabsList className="h-10 w-full p-1">
                {(Object.keys(typeLabels) as NoticeType[]).map((type) => (
                  <TabsTrigger
                    key={type}
                    value={type}
                    className="font-semibold"
                  >
                    {typeLabels[type]}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          <FormField
            control={form.control}
            name="channels"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold">Send by</span>
                  <ChipGroup
                    type="multiple"
                    aria-label="Send by"
                    value={field.value}
                    onValueChange={field.onChange}
                    className="[&_[data-state=off]_svg]:hidden"
                    options={channelOptions}
                  />
                </div>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />

          <FormTextField<NoticeValues> name="subject" label="Subject" />
          <FormTextareaField<NoticeValues>
            name="message"
            label="Message"
            maxLength={1000}
            description={
              channels.includes("sms")
                ? "SMS is sent in English. Long messages are split into parts of 160 characters."
                : undefined
            }
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
