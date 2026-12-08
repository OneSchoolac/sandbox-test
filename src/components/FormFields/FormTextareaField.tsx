import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormDescription from "@/components/common/Form/FormDescription";
import FormItem from "@/components/common/Form/FormItem";
import FormMessage from "@/components/common/Form/FormMessage";
import { Textarea } from "@/components/common/Textarea";
import { cn } from "@/lib/utils";
import type { FieldValues } from "react-hook-form";
import { FieldLabel, type FormFieldBaseProps } from "./FormTextField";

type FormTextareaFieldProps<T extends FieldValues> = FormFieldBaseProps<T> & {
  placeholder?: string;
  maxLength?: number;
};

export function FormTextareaField<T extends FieldValues>({
  name,
  label,
  description,
  required,
  className,
  placeholder,
  maxLength,
}: FormTextareaFieldProps<T>) {
  return (
    <FormField<T>
      name={name}
      render={({ field }) => (
        <FormItem className={cn("content-start", className)}>
          <FieldLabel label={label} required={required} />
          <FormControl>
            <Textarea
              placeholder={placeholder}
              maxLength={maxLength}
              {...field}
              value={field.value ?? ""}
              onChange={(event) =>
                field.onChange(
                  maxLength === undefined
                    ? event.target.value
                    : event.target.value.slice(0, maxLength)
                )
              }
              className="field-sizing-content min-h-28 resize-none"
            />
          </FormControl>
          {description && (
            <FormDescription className="text-xs">{description}</FormDescription>
          )}
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
