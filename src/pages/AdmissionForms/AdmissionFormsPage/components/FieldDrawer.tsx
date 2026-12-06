import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormMessage from "@/components/common/Form/FormMessage";
import FormItem from "@/components/common/Form/FormItem";
import { Input } from "@/components/common/Input";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetFooter from "@/components/common/Sheet/SheetFooter";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { Switch } from "@/components/common/Switch";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { fieldTypes, pickerOrder } from "@/components/FormEngine/fieldTypes";
import {
  createId,
  fieldKeyFrom,
  localize,
} from "@/components/FormEngine/utils";
import {
  fieldTypeIds,
  type FormFieldDef,
  type FormSectionDef,
} from "@/types/formBuilder";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconTrash, IconX } from "@tabler/icons-react";
import { useId } from "react";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { audiencePresets } from "../templates";

const editorSchema = z
  .object({
    labelEn: z.string().trim().min(1, "Add a label"),
    labelBn: z.string().trim(),
    type: z.enum(fieldTypeIds),
    placeholder: z.string().trim(),
    help: z.string().trim(),
    options: z.array(
      z.object({ id: z.string(), value: z.string(), label: z.string().trim() })
    ),
    required: z.boolean(),
    multiple: z.boolean(),
    width: z.enum(["half", "full"]),
    showFor: z.string(),
  })
  .superRefine((values, ctx) => {
    const usesOptions =
      fieldTypes[values.type].hasOptions &&
      (values.type !== "checkbox" || values.multiple);
    if (!usesOptions) return;
    if (values.options.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Add at least one option",
      });
    }
    values.options.forEach((option, index) => {
      if (!option.label) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options", index, "label"],
          message: "Name this option",
        });
      }
    });
  });

type EditorValues = z.infer<typeof editorSchema>;

const typeOptions = pickerOrder.map((type) => ({
  value: type,
  label: fieldTypes[type].label,
}));

const widthOptions = [
  { value: "half", label: "Half row (two per row)" },
  { value: "full", label: "Full row" },
];

const CUSTOM = "custom";

function showForValue(classes: string[] | undefined) {
  if (!classes?.length) return "all";
  const preset = audiencePresets.find(
    (item) =>
      item.classes.length === classes.length &&
      item.classes.every((name) => classes.includes(name))
  );
  return preset?.id ?? CUSTOM;
}

type FieldDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  section: FormSectionDef;
  field: FormFieldDef;
  isNew: boolean;
  /** Answer keys already used in the form (to keep new keys unique). */
  takenKeys: string[];
  onSave: (field: FormFieldDef) => void;
  onDelete: () => void;
};

// Figma 02.05 · Edit field drawer (also "New … field" after 02.06).
export function FieldDrawer({
  open,
  onOpenChange,
  section,
  field,
  isNew,
  takenKeys,
  onSave,
  onDelete,
}: FieldDrawerProps) {
  const requiredId = useId();
  const form = useForm<EditorValues>({
    resolver: zodResolver(editorSchema),
    defaultValues: {
      labelEn: field.label.en,
      labelBn: field.label.bn ?? "",
      type: field.type,
      placeholder: field.placeholder?.en ?? "",
      help: field.help?.en ?? "",
      options: (field.options ?? []).map((option) => ({
        id: option.id,
        value: option.value,
        label: option.label.en,
      })),
      required: field.required,
      multiple: field.multiple ?? false,
      width: field.width,
      showFor: showForValue(field.showForClasses),
    },
  });
  const options = useFieldArray({ control: form.control, name: "options" });
  const type = form.watch("type");
  const multiple = form.watch("multiple");
  const usesOptions =
    fieldTypes[type].hasOptions && (type !== "checkbox" || multiple);

  const showForOptions = [
    { value: "all", label: "All classes" },
    ...audiencePresets.map((preset) => ({
      value: preset.id,
      label: preset.label,
    })),
    ...(form.getValues("showFor") === CUSTOM
      ? [
          {
            value: CUSTOM,
            label: `Custom (${field.showForClasses?.length} classes)`,
          },
        ]
      : []),
  ];

  const submit = (values: EditorValues) => {
    const optionValues = new Set<string>();
    const savedOptions = usesOptions
      ? values.options.map((option) => {
          // Keep stored values stable; derive new ones from the label.
          const value =
            option.value || fieldKeyFrom(option.label, optionValues);
          optionValues.add(value);
          const previous = field.options?.find((item) => item.id === option.id);
          return {
            id: option.id,
            value,
            label: { en: option.label, bn: previous?.label.bn },
          };
        })
      : undefined;

    const preset = audiencePresets.find((item) => item.id === values.showFor);
    onSave({
      ...field,
      key: isNew ? fieldKeyFrom(values.labelEn, takenKeys) : field.key,
      type: values.type,
      label: { en: values.labelEn, bn: values.labelBn || undefined },
      placeholder: values.placeholder ? { en: values.placeholder } : undefined,
      help: values.help ? { en: values.help } : undefined,
      required: values.required,
      multiple: values.type === "checkbox" ? values.multiple : undefined,
      width: values.width,
      options: savedOptions,
      showForClasses:
        values.showFor === CUSTOM
          ? field.showForClasses
          : preset
            ? preset.classes
            : undefined,
    });
  };

  const title = isNew
    ? `New ${fieldTypes[field.type].label.toLowerCase()} field`
    : "Edit field";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-xl font-bold">{title}</SheetTitle>
          <SheetDescription>
            {localize(section.title)}
            {!isNew && ` · ${localize(field.label)}`}
          </SheetDescription>
        </SheetHeader>

        <FormProvider {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(submit)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="grid flex-1 content-start gap-5 overflow-y-auto px-6 py-5">
              <FormTextField<EditorValues>
                name="labelEn"
                label="Label (English)"
              />
              <FormTextField<EditorValues>
                name="labelBn"
                label="Label (Bangla)"
                description="Shown when the applicant switches to বাংলা"
              />
              <FormSelectField<EditorValues>
                name="type"
                label="Field type"
                options={typeOptions}
              />
              {type !== "checkbox" && type !== "radio" && (
                <FormTextField<EditorValues>
                  name="placeholder"
                  label="Placeholder"
                  placeholder={fieldTypes[type].defaultPlaceholder}
                />
              )}
              <FormTextField<EditorValues>
                name="help"
                label="Help text"
                placeholder="Shown under the field"
              />

              {type === "checkbox" && (
                <FormField
                  control={form.control}
                  name="multiple"
                  render={({ field: control }) => (
                    <CheckboxField
                      checked={control.value}
                      onCheckedChange={control.onChange}
                      label="Allow several choices"
                      description="Off: a single yes / no tick box"
                    />
                  )}
                />
              )}

              {usesOptions && (
                <FormField
                  control={form.control}
                  name="options"
                  render={() => (
                    <FormItem className="content-start gap-2">
                      <span className="text-sm font-semibold">Options</span>
                      <ul className="grid gap-2">
                        {options.fields.map((option, index) => (
                          <li key={option.id} className="grid gap-1">
                            <div className="flex items-center gap-2">
                              <Input
                                aria-label={`Option ${index + 1}`}
                                {...form.register(`options.${index}.label`)}
                                className="h-10"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-9 shrink-0"
                                onClick={() => options.remove(index)}
                              >
                                <IconX />
                                <span className="sr-only">
                                  Remove option {index + 1}
                                </span>
                              </Button>
                            </div>
                            {form.formState.errors.options?.[index]?.label && (
                              <p className="text-destructive text-xs">
                                {
                                  form.formState.errors.options[index]?.label
                                    ?.message
                                }
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                      <Button
                        type="button"
                        variant="link"
                        className="text-ring h-auto justify-start p-0 font-semibold"
                        onClick={() =>
                          options.append({
                            id: createId("opt"),
                            value: "",
                            label: "",
                          })
                        }
                      >
                        + Add option
                      </Button>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="required"
                render={({ field: control }) => (
                  <div className="flex items-center gap-4 rounded-lg border p-4">
                    <label htmlFor={requiredId} className="grid flex-1 gap-0.5">
                      <span className="text-sm font-semibold">Required</span>
                      <span className="text-muted-foreground text-xs">
                        Applicants can’t submit without it
                      </span>
                    </label>
                    <Switch
                      id={requiredId}
                      checked={control.value}
                      onCheckedChange={control.onChange}
                    />
                  </div>
                )}
              />

              <FormSelectField<EditorValues>
                name="width"
                label="Width"
                options={widthOptions}
              />
              <FormSelectField<EditorValues>
                name="showFor"
                label="Show for"
                options={showForOptions}
              />
              {!isNew && (
                <div className="grid gap-1">
                  <span className="text-sm font-semibold">Answer key</span>
                  <p className="text-muted-foreground font-mono text-xs">
                    {field.key} · stays the same so past answers still match
                  </p>
                </div>
              )}
            </div>

            <SheetFooter className="mt-0 flex-row items-center border-t px-6 py-4">
              {!isNew && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive mr-auto px-2"
                  onClick={onDelete}
                >
                  <IconTrash />
                  Delete field
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                className={isNew ? "ml-auto" : undefined}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save field</Button>
            </SheetFooter>
          </form>
        </FormProvider>
      </SheetContent>
    </Sheet>
  );
}
