import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import type { InputFormType, InputType } from "@/types/dynamicformTypes";
import { Trash2 } from "lucide-react";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import Field from "./Field";

interface SectionProps {
  index: number;
  onRemove: () => void;
  formType: "create" | "update";
}

const Section = ({ index, onRemove, formType }: SectionProps) => {
  const {
    control,
    formState: { errors },
    watch,
  } = useFormContext<InputFormType>();
  const { fields, append, remove, update } = useFieldArray({
    control,
    name: `sections.${index}.fields`,
  });
  const section = watch(`sections.${index}`);

  const handleAddField = () => {
    const fieldObj: InputType = {
      label: "",
      key: "",
      type: "text",
      is_required: false,
      default_value: "",
      placeholder: "",
      col: 1,
      is_disabled: false,
    };

    if (formType === "update") {
      fieldObj.operation = "add";
    }

    append(fieldObj);
  };

  const handleRemoveField = (fieldIndex: number) => {
    if (formType === "update" && fields[fieldIndex]?.operation !== "add") {
      const obj = { ...fields[fieldIndex] };
      obj.operation = "remove";
      update(fieldIndex, obj);
    } else {
      remove(fieldIndex);
    }
  };

  return (
    <div className="border border-border rounded-lg p-4 bg-muted/40">
      <div className="flex items-center gap-4 mb-4">
        <div className="flex-1">
          <label className="block text-sm font-medium mb-1">
            Section Title
          </label>
          <Controller
            name={`sections.${index}.title`}
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                placeholder="Section Title"
                disabled={section.is_disabled}
              />
            )}
          />
          {errors.sections?.[index]?.title && (
            <p className="text-destructive text-sm mt-1">
              {errors.sections?.[index]?.title?.message}
            </p>
          )}
        </div>
        {!section.is_disabled && (
          <button type="button" onClick={onRemove} className="mt-6">
            <Trash2 className="h-5 w-5 text-red-500" />
          </button>
        )}
      </div>

      <div className="space-y-4">
        {fields.map((field, fieldIndex) =>
          field?.operation === "remove" ? null : (
            <Field
              key={field.id}
              sectionIndex={index}
              fieldIndex={fieldIndex}
              onRemove={() => handleRemoveField(fieldIndex)}
              disabled={field.is_disabled}
              formType={formType}
            />
          )
        )}
      </div>

      <div className="mt-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handleAddField}
          type="button"
        >
          Add Field
        </Button>
      </div>
    </div>
  );
};

export default Section;
