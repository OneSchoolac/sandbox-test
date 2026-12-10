import { IconCalendar } from "@tabler/icons-react";
import { useRef, useState } from "react";
import type { FieldValues } from "react-hook-form";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormDescription from "@/components/common/Form/FormDescription";
import FormItem from "@/components/common/Form/FormItem";
import FormMessage from "@/components/common/Form/FormMessage";
import { Input } from "@/components/common/Input";
import { currentDateSettings, formatDay, parseDay } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { FieldLabel, type FormFieldBaseProps } from "./FormTextField";

type DateInputProps = {
  /** yyyy-mm-dd, or "" when empty. */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  id?: string;
  name?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
  className?: string;
  ref?: React.Ref<HTMLInputElement>;
};

/**
 * A date typed and shown in the school's format (D12) instead of the browser's
 * locale, with the browser's own calendar one click away. The value stays
 * yyyy-mm-dd. Text that isn't a date is kept as typed and reported as ""
 * so the form's validation asks for a date.
 */
export function DateInput({ value, onChange, onBlur, className, ref, ...rest }: DateInputProps) {
  const picker = useRef<HTMLInputElement>(null);
  const shown = value ? formatDay(value) : "";
  const [draft, setDraft] = useState<string | null>(null);
  const placeholder = currentDateSettings().date_format;

  return (
    <div className="relative">
      <Input
        {...rest}
        ref={ref}
        inputMode={placeholder.includes("mmm") ? "text" : "numeric"}
        autoComplete="off"
        placeholder={placeholder}
        value={draft ?? shown}
        onChange={(event) => {
          const text = event.target.value;
          setDraft(text);
          const parsed = parseDay(text);
          onChange(parsed ?? "");
        }}
        onBlur={() => {
          if (draft !== null && parseDay(draft)) setDraft(null);
          onBlur?.();
        }}
        className={cn("h-11 pr-11", className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="text-muted-foreground absolute top-1/2 right-1 size-9 -translate-y-1/2"
        onClick={() => {
          const el = picker.current;
          if (!el) return;
          if (typeof el.showPicker === "function") el.showPicker();
          else el.click();
        }}
      >
        <IconCalendar />
        <span className="sr-only">Choose a date</span>
      </Button>
      <input
        ref={picker}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={value}
        onChange={(event) => {
          setDraft(null);
          onChange(event.target.value);
        }}
        className="pointer-events-none absolute right-0 bottom-0 h-0 w-0 opacity-0"
      />
    </div>
  );
}

/** Labelled date field bound to the surrounding react-hook-form <FormProvider>. */
export function FormDateField<T extends FieldValues>({
  name,
  label,
  description,
  required,
  className,
}: FormFieldBaseProps<T>) {
  return (
    <FormField<T>
      name={name}
      render={({ field }) => (
        <FormItem className={cn("content-start", className)}>
          <FieldLabel label={label} required={required} />
          <FormControl>
            <DateInput
              name={field.name}
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
            />
          </FormControl>
          {description && <FormDescription className="text-xs">{description}</FormDescription>}
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
