import { isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconMail } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { requestEmailChange, useAccount } from "../store";
import type { DialogProps } from "../type";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});
type Values = z.infer<typeof schema>;

// PRD identity/05 ¹ Email change: POST /me/email sends a link to the new
// address; the sign-in email changes only when it is opened.
export function ChangeEmailDialog({ open, onOpenChange }: DialogProps) {
  const { profile } = useAccount();
  const [sentTo, setSentTo] = useState<string>();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    const next = email.toLowerCase();
    if (next === profile.email) {
      form.setError("email", { message: "That's already your sign-in email." });
      return;
    }
    try {
      await requestEmailChange(next);
      setSentTo(next);
    } catch (err) {
      form.setError("email", {
        message:
          isApiError(err) && err.error === "email_taken"
            ? "This email is already used by another account."
            : "Couldn't send the link. Try again.",
      });
    }
  });

  if (sentTo) {
    return (
      <DialogShell
        open={open}
        onOpenChange={onOpenChange}
        size="sm"
        icon={IconMail}
        title="Check your new inbox"
        description={`We sent a confirmation link to ${sentTo}. Your sign-in email changes when you open it. Until then, keep using ${profile.email}.`}
        footer={
          <Button size="lg" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        }
      />
    );
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconMail}
      title="Change sign-in email"
      description="We'll send a confirmation link to the new address."
      onSubmit={onSubmit}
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
          <Button type="submit" size="lg">
            Send link
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <FormTextField<Values>
          name="email"
          label="New email"
          type="email"
          autoComplete="email"
          inputMode="email"
        />
      </FormProvider>
    </DialogShell>
  );
}
