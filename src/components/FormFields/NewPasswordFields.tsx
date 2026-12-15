import { PasswordStrength } from "@/components/PasswordStrength";
import type { NewPasswordValues } from "@/lib/password";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormPasswordField } from "./FormPasswordField";

/**
 * "New password" with the strength rules under it, plus "Confirm new password".
 * Bind with `newPasswordSchema` (lib/password.ts) in a form using mode "onTouched".
 */
export function NewPasswordFields({ label }: { label?: string }) {
  const { t } = useTranslation();
  const { watch } = useFormContext<NewPasswordValues>();

  return (
    <>
      <FormPasswordField<NewPasswordValues>
        name="password"
        label={label ?? t("password.newPassword")}
        autoComplete="new-password"
      >
        <PasswordStrength value={watch("password") ?? ""} className="mt-1" />
      </FormPasswordField>
      <FormPasswordField<NewPasswordValues>
        name="confirm"
        label={t("password.confirmNew")}
        autoComplete="new-password"
      />
    </>
  );
}
