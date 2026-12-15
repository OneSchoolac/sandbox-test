import {
  forgotPassword,
  isApiError,
  resetPassword,
} from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { ChoiceCards } from "@/components/ChoiceCards";
import { DialogShell } from "@/components/DialogShell";
import { NewPasswordFields } from "@/components/FormFields/NewPasswordFields";
import { OtpInput } from "@/components/OtpInput";
import { AuthContext } from "@/context/AuthProvider";
import { maskEmail } from "@/lib/identity";
import { newPasswordSchema, type NewPasswordValues } from "@/lib/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconCircleCheck, IconKey, IconLoader2 } from "@tabler/icons-react";
import { useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormProvider, useForm } from "react-hook-form";
import type { DialogProps } from "../type";

type Channel = "sms" | "email";


// PRD identity/02 §In-app variant (Figma A13.06 – A13.07). The user never types
// the identifier; after the reset every session ends, this one included.
export function ForgotCurrentPasswordDialog({
  open,
  onOpenChange,
}: DialogProps) {
  const { logout, me } = useContext(AuthContext);
  const { t } = useTranslation("account");
  const codeErrors: Record<string, string> = {
    code_expired: t("dialogs.codeExpired"),
    code_attempts_exceeded: t("dialogs.codeAttempts"),
  };
  const email = me?.user.email ?? "";
  const phoneMasked = me?.user.phone_masked ?? null;
  const [step, setStep] = useState<"channel" | "reset" | "done">("channel");
  const [channel, setChannel] = useState<Channel>(
    phoneMasked ? "sms" : "email"
  );
  const [sentTo, setSentTo] = useState("");
  const [sending, setSending] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();
  const form = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    mode: "onTouched",
    defaultValues: { password: "", confirm: "" },
  });
  const { isSubmitting } = form.formState;
  const ready =
    code.length === 6 && newPasswordSchema.safeParse(form.watch()).success;

  // The sign-in email identifies the account; the API sends the code to the
  // email and the mobile on file, so either choice receives it.
  const identifier = email;

  const sendCode = async () => {
    setSending(true);
    try {
      await forgotPassword({ identifier });
    } finally {
      setSending(false);
    }
    setSentTo(
      channel === "sms" && phoneMasked ? phoneMasked : maskEmail(email)
    );
    setCode("");
    setCodeError(undefined);
    setStep("reset");
  };

  // One screen: code + new password; /reset checks the code itself.
  const update = form.handleSubmit(async ({ password }) => {
    setCodeError(undefined);
    try {
      await resetPassword({ identifier, code, password });
      setStep("done");
    } catch (err) {
      if (isApiError(err) && err.error === "weak_password") {
        form.setError("password", {
          message: t("security.weakPassword"),
        });
      } else if (isApiError(err)) {
        setCodeError(
          codeErrors[err.error] ??
            t("dialogs.wrongCodeLatest")
        );
      }
    }
  });

  if (step === "done") {
    return (
      <DialogShell
        open={open}
        onOpenChange={(next) => !next && logout()}
        size="sm"
        icon={IconCircleCheck}
        iconTone="success"
        title={t("dialogs.passwordUpdated")}
        description={t("dialogs.passwordUpdatedHint")}
        footer={
          <Button size="lg" onClick={logout}>
            {t("dialogs.signInAgain")}
          </Button>
        }
      />
    );
  }

  if (step === "channel") {
    return (
      <DialogShell
        open={open}
        onOpenChange={onOpenChange}
        size="sm"
        icon={IconKey}
        title={t("dialogs.whereToSend")}
        description={t("dialogs.whereToSendHint")}
        footer={
          <>
            <Button
              variant="outline"
              size="lg"
              onClick={() => onOpenChange(false)}
            >
              {t("actions.cancel", { ns: "common" })}
            </Button>
            <Button size="lg" onClick={sendCode} disabled={sending}>
              {sending && <IconLoader2 className="animate-spin" />}
              {t("dialogs.sendCode")}
            </Button>
          </>
        }
      >
        <ChoiceCards
          aria-label={t("dialogs.sendCodeTo")}
          value={channel}
          onValueChange={setChannel}
          indicator
          options={[
            ...(phoneMasked
              ? [
                  {
                    value: "sms" as const,
                    title: t("dialogs.textMe"),
                    description: phoneMasked,
                  },
                ]
              : []),
            {
              value: "email" as const,
              title: t("dialogs.emailMe"),
              description: maskEmail(email),
            },
          ]}
        />
      </DialogShell>
    );
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconKey}
      title={t("dialogs.setNewPassword")}
      description={t("dialogs.setNewPasswordHint", { sentTo })}
      onSubmit={update}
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
          <Button type="submit" size="lg" disabled={!ready || isSubmitting}>
            {isSubmitting && <IconLoader2 className="animate-spin" />}
            {t("security.updatePassword")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid gap-2">
          <p className="text-sm font-semibold">{t("dialogs.code")}</p>
          <OtpInput
            value={code}
            onChange={(value) => {
              setCode(value);
              setCodeError(undefined);
            }}
            invalid={!!codeError}
            autoFocus
          />
          {codeError && (
            <p role="alert" className="text-destructive text-sm">
              {codeError}
            </p>
          )}
          <div className="text-muted-foreground flex flex-wrap justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={sendCode}
              className="text-ring font-semibold hover:underline"
            >
              {t("dialogs.sendNewCode")}
            </button>
          </div>
        </div>
        <FormProvider {...form}>
          <NewPasswordFields />
        </FormProvider>
      </div>
    </DialogShell>
  );
}
