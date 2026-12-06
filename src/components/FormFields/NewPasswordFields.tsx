import { PasswordStrength } from "@/components/PasswordStrength";
import type { NewPasswordValues } from "@/lib/password";
import { useFormContext } from "react-hook-form";
import { FormPasswordField } from "./FormPasswordField";

/**
 * "New password" with the strength rules under it, plus "Confirm new password".
 * Bind with `newPasswordSchema` (lib/password.ts) in a form using mode "onTouched".
 */
export function NewPasswordFields({
  label = "New password",
}: {
  label?: string;
}) {
  const { watch } = useFormContext<NewPasswordValues>();

  return (
    <>
      <FormPasswordField<NewPasswordValues>
        name="password"
        label={label}
        autoComplete="new-password"
      >
        <PasswordStrength value={watch("password") ?? ""} className="mt-1" />
      </FormPasswordField>
      <FormPasswordField<NewPasswordValues>
        name="confirm"
        label="Confirm new password"
        autoComplete="new-password"
      />
    </>
  );
}
