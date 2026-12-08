import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormDescription from "@/components/common/Form/FormDescription";
import FormItem from "@/components/common/Form/FormItem";
import FormLabel from "@/components/common/Form/FormLabel";
import FormMessage from "@/components/common/Form/FormMessage";
import { Input } from "@/components/common/Input";
import { cn } from "@/lib/utils";
import type { FieldPath, FieldValues } from "react-hook-form";

export type FormFieldBaseProps<T extends FieldValues> = {
  name: FieldPath<T>;
  label: string;
  description?: React.ReactNode;
  required?: boolean;
  className?: string;
};

export function FieldLabel({
  label,
  required,
}: {
  label: string;
  required?: boolean;
}) {
  return (
    <FormLabel className="font-semibold">
      {label}
      {required && (
        <span aria-hidden className="text-destructive -ml-1">
          *
        </span>
      )}
    </FormLabel>
  );
}

type FormTextFieldProps<T extends FieldValues> = FormFieldBaseProps<T> & {
  type?: React.HTMLInputTypeAttribute;
  placeholder?: string;
  /** Fixed text inside the field, e.g. "+880". */
  prefix?: string;
  /** Leading icon inside the field, e.g. IconMail. */
  icon?: React.ComponentType<{ className?: string }>;
  readOnly?: boolean;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
};

/** Labelled text input bound to the surrounding react-hook-form <FormProvider>. */
export function FormTextField<T extends FieldValues>({
  name,
  label,
  description,
  required,
  className,
  type = "text",
  placeholder,
  prefix,
  icon: Icon,
  readOnly,
  autoComplete,
  inputMode,
  maxLength,
}: FormTextFieldProps<T>) {
  return (
    <FormField<T>
      name={name}
      render={({ field }) => (
        <FormItem className={cn("content-start", className)}>
          <FieldLabel label={label} required={required} />
          <div className="relative">
            {Icon && (
              <Icon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2" />
            )}
            {prefix && (
              <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm">
                {prefix}
              </span>
            )}
            <FormControl>
              <Input
                type={type}
                placeholder={placeholder}
                readOnly={readOnly}
                autoComplete={autoComplete}
                inputMode={inputMode}
                maxLength={
                  prefix === "+880" && type === "tel" ? undefined : maxLength
                }
                {...field}
                value={field.value ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  const localMobile = value.replace(/^0(?=1)/, "");
                  field.onChange(
                    prefix === "+880" && type === "tel"
                      ? localMobile.slice(
                          0,
                          localMobile.includes("-") ? 11 : 10
                        )
                      : maxLength === undefined
                        ? value
                        : value.slice(0, maxLength)
                  );
                }}
                className={cn(
                  "h-11",
                  prefix && "pl-14",
                  Icon && "pl-10.5",
                  readOnly &&
                    "bg-muted/50 text-muted-foreground focus-visible:ring-0"
                )}
              />
            </FormControl>
          </div>
          {description && (
            <FormDescription className="text-xs">{description}</FormDescription>
          )}
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
