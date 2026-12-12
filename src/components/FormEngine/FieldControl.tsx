import { CheckboxField } from "@/components/CheckboxField";
import { Input } from "@/components/common/Input";
import RadioGroup from "@/components/common/RadioGroup";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { Textarea } from "@/components/common/Textarea";
import { RadioField } from "@/components/RadioField";
import { cn } from "@/lib/utils";
import type { FormFieldDef, Locale } from "@/types/formBuilder";
import { IconPaperclip, IconPhoto } from "@tabler/icons-react";
import type { AnswerValue } from "./answers";
import { fieldTypes } from "./fieldTypes";
import { isNumberLike, localize, shrinkPhoto, toAsciiDigits } from "./utils";

type FieldControlProps = {
  field: FormFieldDef;
  value: AnswerValue;
  onChange: (value: AnswerValue) => void;
  onBlur?: () => void;
  id: string;
  invalid?: boolean;
  describedBy?: string;
  locale?: Locale;
};

const inputTypes: Partial<Record<FormFieldDef["type"], string>> = {
  email: "email",
  phone: "tel",
  date: "date",
};

/** Applicant-facing input for one field, chosen by field type. */
export function FieldControl({
  field,
  value,
  onChange,
  onBlur,
  id,
  invalid,
  describedBy,
  locale = "en",
}: FieldControlProps) {
  const placeholder =
    localize(field.placeholder, locale) ||
    fieldTypes[field.type].defaultPlaceholder;
  const common = {
    id,
    onBlur,
    "aria-invalid": invalid || undefined,
    "aria-describedby": describedBy,
  };
  const text = typeof value === "string" ? value : "";

  switch (field.type) {
    case "longText":
      return (
        <Textarea
          {...common}
          value={text}
          placeholder={placeholder}
          maxLength={field.validation?.maxLength}
          onChange={(event) =>
            onChange(event.target.value.slice(0, field.validation?.maxLength))
          }
          className="min-h-24"
        />
      );

    case "dropdown":
      return (
        <Select value={text} onValueChange={onChange}>
          <SelectTrigger
            {...common}
            className="w-full data-[size=default]:h-11"
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((option) => (
              <SelectItem key={option.id} value={option.value}>
                {localize(option.label, locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );

    case "radio":
      return (
        <RadioGroup
          {...common}
          value={text}
          onValueChange={onChange}
          className="gap-3 pt-1"
        >
          {field.options?.map((option) => (
            <RadioField
              key={option.id}
              value={option.value}
              label={localize(option.label, locale)}
            />
          ))}
        </RadioGroup>
      );

    case "checkbox": {
      if (!field.multiple) {
        return (
          <CheckboxField
            checked={value === true}
            onCheckedChange={onChange}
            label={localize(field.placeholder, locale) || "Yes"}
            className="pt-1"
          />
        );
      }
      const selected = Array.isArray(value) ? value : [];
      return (
        <div
          role="group"
          aria-describedby={describedBy}
          className="grid gap-3 pt-1"
        >
          {field.options?.map((option) => (
            <CheckboxField
              key={option.id}
              checked={selected.includes(option.value)}
              onCheckedChange={(on) =>
                onChange(
                  on
                    ? [...selected, option.value]
                    : selected.filter((item) => item !== option.value)
                )
              }
              label={localize(option.label, locale)}
            />
          ))}
        </div>
      );
    }

    case "photo":
    case "file": {
      const file = value instanceof File ? value : null;
      const Icon = field.type === "photo" ? IconPhoto : IconPaperclip;
      const accept =
        field.validation?.accept?.join(",") ??
        (field.type === "photo" ? "image/*" : undefined);
      return (
        <label
          className={cn(
            "border-input has-[:focus-visible]:border-ring has-[:focus-visible]:ring-ring/50 flex h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3 text-sm shadow-xs has-[:focus-visible]:ring-[3px]",
            invalid && "border-destructive"
          )}
        >
          <Icon className="text-muted-foreground size-4 shrink-0" />
          <span className={cn("truncate", !file && "text-muted-foreground")}>
            {file ? file.name : placeholder}
          </span>
          <input
            {...common}
            type="file"
            accept={accept}
            className="sr-only"
            onChange={async (event) => {
              const picked = event.target.files?.[0] ?? null;
              onChange(
                picked && field.type === "photo"
                  ? await shrinkPhoto(picked)
                  : picked
              );
            }}
          />
        </label>
      );
    }

    default:
      return (
        <Input
          {...common}
          type={inputTypes[field.type] ?? "text"}
          inputMode={field.type === "number" ? "decimal" : undefined}
          value={text}
          placeholder={placeholder}
          maxLength={field.validation?.maxLength}
          onChange={(event) => {
            const typed = isNumberLike(field)
              ? toAsciiDigits(event.target.value)
              : event.target.value;
            onChange(typed.slice(0, field.validation?.maxLength));
          }}
          className="h-11"
        />
      );
  }
}
