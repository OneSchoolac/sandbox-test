import { isApiError, resetPassword } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { NewPasswordFields } from "@/components/FormFields/NewPasswordFields";
import { newPasswordSchema, type NewPasswordValues } from "@/lib/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { AuthHeader } from "../components/AuthHeader";
import { FormAlert } from "../components/FormAlert";
import type authEn from "@/i18n/locales/en/auth";

type ForgotCopy = typeof authEn.forgot;

type NewPasswordStepProps = {
  copy: ForgotCopy;
  identifier: string;
  code: string;
  onDone: () => void;
  /** The code died meanwhile: back to the code step with this message. */
  onCodeRejected: (message: string) => void;
};

// Figma 00.06.
export function NewPasswordStep({
  copy,
  identifier,
  code,
  onDone,
  onCodeRejected,
}: NewPasswordStepProps) {
  const [error, setError] = useState<string>();
  const form = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    mode: "onTouched",
    defaultValues: { password: "", confirm: "" },
  });
  const { isSubmitting } = form.formState;
  const ready = newPasswordSchema.safeParse(form.watch()).success;

  const onSubmit = async ({ password }: NewPasswordValues) => {
    setError(undefined);
    try {
      await resetPassword({ identifier, code, password });
      onDone();
    } catch (err) {
      if (!isApiError(err)) {
        setError("Can't reach OneSchool. Check your connection and try again.");
      } else if (err.error === "weak_password") {
        form.setError("password", { message: copy.password.weak });
      } else {
        onCodeRejected(
          err.error === "code_expired" ? copy.code.expired : copy.code.invalid
        );
      }
    }
  };

  return (
    <div>
      <AuthHeader
        title={copy.password.title}
        description={copy.password.subtitle}
      />
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
        >
          <NewPasswordFields />
          {error && <FormAlert>{error}</FormAlert>}
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full"
            disabled={!ready || isSubmitting}
          >
            {isSubmitting && <IconLoader2 className="animate-spin" />}
            {copy.password.submit}
          </Button>
        </form>
      </FormProvider>
    </div>
  );
}
