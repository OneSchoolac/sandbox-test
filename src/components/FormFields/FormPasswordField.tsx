import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormDescription from "@/components/common/Form/FormDescription";
import FormItem from "@/components/common/Form/FormItem";
import FormMessage from "@/components/common/Form/FormMessage";
import { PasswordInput } from "@/components/PasswordInput";
import { cn } from "@/lib/utils";
import type { FieldValues } from "react-hook-form";
import { FieldLabel, type FormFieldBaseProps } from "./FormTextField";

type FormPasswordFieldProps<T extends FieldValues> = FormFieldBaseProps<T> & {
  placeholder?: string;
  autoComplete?: "current-password" | "new-password";
  /** Rendered under the input, e.g. <PasswordStrength />. */
  children?: React.ReactNode;
};

export function FormPasswordField<T extends FieldValues>({
  name,
  label,
  description,
  required,
  className,
  placeholder,
  autoComplete = "current-password",
  children,
}: FormPasswordFieldProps<T>) {
  return (
    <FormField<T>
      name={name}
      render={({ field }) => (
        <FormItem className={cn("content-start", className)}>
          <FieldLabel label={label} required={required} />
          <FormControl>
            <PasswordInput
              placeholder={placeholder}
              autoComplete={autoComplete}
              {...field}
              value={field.value ?? ""}
              className="h-11"
            />
          </FormControl>
          {description && (
            <FormDescription className="text-xs">{description}</FormDescription>
          )}
          <FormMessage className="text-xs" />
          {children}
        </FormItem>
      )}
    />
  );
}
