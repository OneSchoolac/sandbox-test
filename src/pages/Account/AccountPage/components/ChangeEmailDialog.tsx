import { isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconMail } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { requestEmailChange, useAccount } from "../store";
import type { DialogProps } from "../type";

type Values = { email: string };

// PRD identity/05 ¹ Email change: POST /me/email sends a link to the new
// address; the sign-in email changes only when it is opened.
export function ChangeEmailDialog({ open, onOpenChange }: DialogProps) {
  const { profile } = useAccount();
  const { t } = useTranslation("account");
  const schema = useMemo(
    () => z.object({ email: z.string().trim().email(t("profile.errors.email")) }),
    [t]
  );
  const [sentTo, setSentTo] = useState<string>();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    const next = email.toLowerCase();
    if (next === profile.email) {
      form.setError("email", { message: t("dialogs.sameEmail") });
      return;
    }
    try {
      await requestEmailChange(next);
      setSentTo(next);
    } catch (err) {
      form.setError("email", {
        message:
          isApiError(err) && err.error === "email_taken"
            ? t("dialogs.emailTaken")
            : t("dialogs.linkFailed"),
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
        title={t("dialogs.checkInbox")}
        description={t("dialogs.checkInboxHint", {
          sentTo,
          current: profile.email,
        })}
        footer={
          <Button size="lg" onClick={() => onOpenChange(false)}>
            {t("dialogs.done")}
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
      title={t("dialogs.changeEmail")}
      description={t("dialogs.changeEmailHint")}
      onSubmit={onSubmit}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            {t("actions.cancel", { ns: "common" })}
          </Button>
          <Button type="submit" size="lg">
            {t("dialogs.sendLink")}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <FormTextField<Values>
          name="email"
          label={t("dialogs.newEmail")}
          type="email"
          autoComplete="email"
          inputMode="email"
        />
      </FormProvider>
    </DialogShell>
  );
}
