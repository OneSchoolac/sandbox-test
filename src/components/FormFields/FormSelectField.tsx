import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormDescription from "@/components/common/Form/FormDescription";
import FormItem from "@/components/common/Form/FormItem";
import FormMessage from "@/components/common/Form/FormMessage";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { cn } from "@/lib/utils";
import type { FieldValues } from "react-hook-form";
import { FieldLabel, type FormFieldBaseProps } from "./FormTextField";

type FormSelectFieldProps<T extends FieldValues> = FormFieldBaseProps<T> & {
  options: { value: string; label: string }[];
  placeholder?: string;
};

export function FormSelectField<T extends FieldValues>({
  name,
  label,
  description,
  required,
  className,
  options,
  placeholder,
}: FormSelectFieldProps<T>) {
  return (
    <FormField<T>
      name={name}
      render={({ field }) => (
        <FormItem className={cn("content-start", className)}>
          <FieldLabel label={label} required={required} />
          <Select value={field.value ?? ""} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger
                onBlur={field.onBlur}
                className="w-full data-[size=default]:h-11"
              >
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {description && (
            <FormDescription className="text-xs">{description}</FormDescription>
          )}
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
