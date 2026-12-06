import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { Input } from "@/components/common/Input";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectGroup } from "@/components/common/Select/SelectGroup";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import type { InputFormType } from "@/types/dynamicformTypes";
import { MULTIPLE_OPTION_TYPES, TEXT_INPUT_TYPES } from "@/utils/const";
import clsx from "clsx";
import { Trash2 } from "lucide-react";
import React from "react";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import Select from "../common/Select";

interface FieldProps {
  sectionIndex: number;
  fieldIndex: number;
  onRemove: () => void;
  formType: "create" | "update";
  disabled?: boolean;
}

const Field = ({
  sectionIndex,
  fieldIndex,
  onRemove,
  disabled,
  formType,
}: FieldProps) => {
  const {
    control,
    watch,
    formState: { errors },
  } = useFormContext<InputFormType>();
  const fieldPath = `sections.${sectionIndex}.fields.${fieldIndex}` as const;
  const fieldType = watch(`${fieldPath}.type`);
  // TODO: Check if this is needed
  // const options = watch(`${fieldPath}.dropdown_values`);

  const { fields, append, remove, update } = useFieldArray({
    control,
    name: `${fieldPath}.dropdown_values`,
  });

  const handleAddDropdownValue = () => {
    const dropdownObj: { label: string; value: string; operation?: string } = {
      label: "",
      value: "",
    };

    if (formType === "update") {
      dropdownObj.operation = "add";
    }

    append(dropdownObj);
  };

  const handleRemoveDropdownValue = (valueIndex: number) => {
    if (formType === "update" && fields[valueIndex]?.operation !== "add") {
      const obj = { ...fields[valueIndex] };
      obj.operation = "remove";
      update(valueIndex, obj);
    } else {
      remove(valueIndex);
    }
  };

  // Initialize dropdown values when type changes to select/radio/checkbox
  React.useEffect(() => {
    if (
      ["select", "radio", "checkbox"].includes(fieldType as string) &&
      (!fields || fields.length === 0)
    ) {
      append({ label: "", value: "" });
    }
  }, [fieldType, fields, append]);

  return (
    <div className="border border-border rounded p-4 bg-card">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Label</label>
          <Controller
            name={`${fieldPath}.label`}
            control={control}
            render={({ field }) => (
              <Input {...field} placeholder="Field Label" disabled={disabled} />
            )}
          />
          {errors?.sections?.[sectionIndex]?.fields?.[fieldIndex]?.label && (
            <p className="text-red-500 text-sm">
              {
                errors.sections?.[sectionIndex]?.fields?.[fieldIndex]?.label
                  ?.message
              }
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Key</label>
          <Controller
            name={`${fieldPath}.key`}
            control={control}
            render={({ field }) => (
              <Input {...field} placeholder="Field Key" disabled={disabled} />
            )}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Type</label>
          <Controller
            name={`${fieldPath}.type`}
            control={control}
            render={({ field: { value, onChange } }) => (
              <Select
                value={value as string}
                onValueChange={onChange}
                disabled={disabled}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select field type" />
                </SelectTrigger>
                <SelectContent className="z-[101]">
                  <SelectGroup>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="number">Number</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="tel">Phone</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                    <SelectItem value="textarea">Text Area</SelectItem>
                    <SelectItem value="select">Dropdown</SelectItem>
                    <SelectItem value="radio">Radio</SelectItem>
                    <SelectItem value="checkbox">Checkbox</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Default Value
          </label>
          <Controller
            name={`${fieldPath}.default_value`}
            control={control}
            render={({ field }) => {
              if (MULTIPLE_OPTION_TYPES.includes(fieldType)) {
                return (
                  <Select
                    value={field?.value || "asd"}
                    onValueChange={field.onChange}
                    disabled={!!field.disabled || disabled}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a type" />
                    </SelectTrigger>
                    <SelectContent className="z-[106]">
                      {fields?.map(
                        (option, index) =>
                          option?.value && (
                            <SelectItem key={index} value={option.value}>
                              {option.label}
                            </SelectItem>
                          )
                      )}
                    </SelectContent>
                  </Select>
                );
              }
              return (
                <Input
                  type={
                    TEXT_INPUT_TYPES.includes(fieldType) ? fieldType : "text"
                  }
                  disabled={!!field.disabled || disabled}
                  className="w-full block"
                  {...field}
                />
              );
            }}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Placeholder</label>
          <Controller
            name={`${fieldPath}.placeholder`}
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                placeholder="Placeholder text"
                disabled={disabled}
              />
            )}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Column Width</label>
          <Controller
            name={`${fieldPath}.col`}
            control={control}
            render={({ field: { value, onChange } }) => (
              <Select
                value={value?.toString()}
                onValueChange={(val) => onChange(parseInt(val))}
                disabled={disabled}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select column width" />
                </SelectTrigger>
                <SelectContent className="z-[101]">
                  <SelectGroup>
                    <SelectItem value="1">Full Column</SelectItem>
                    <SelectItem value="2">Half Column</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center space-x-4">
          <Controller
            name={`${fieldPath}.is_required`}
            control={control}
            render={({ field: { value, onChange } }) => (
              <label
                className={clsx("flex items-center space-x-2", [
                  !disabled ? "cursor-pointer" : "cursor-not-allowed",
                ])}
              >
                <Checkbox
                  checked={value}
                  onCheckedChange={onChange}
                  disabled={disabled}
                />
                <span className="text-sm font-medium">Required</span>
              </label>
            )}
          />
          {/* <Controller
            name={`${fieldPath}.is_disabled`}
            control={control}
            render={({ field: { value, onChange } }) => (
              <label className="flex items-center space-x-2">
                <Checkbox checked={value} onCheckedChange={onChange} />
                <span className="text-sm font-medium">Read Only</span>
              </label>
            )}
          /> */}
        </div>
      </div>

      <Controller
        name={`${fieldPath}.type`}
        control={control}
        render={({ field: { value } }) => (
          <>
            {(value === "select" ||
              value === "radio" ||
              value === "checkbox") && (
              <div className="mt-4">
                <label className="block text-sm font-medium mb-2">
                  Options
                </label>
                <div className="space-y-2">
                  {fields.map((option, valueIndex) =>
                    option?.operation === "remove" ? null : (
                      <div key={option.id} className="flex gap-4">
                        <div className="flex-1">
                          <Controller
                            name={`${fieldPath}.dropdown_values.${valueIndex}.label`}
                            control={control}
                            render={({ field }) => (
                              <Input
                                {...field}
                                placeholder="Option Label"
                                disabled={disabled}
                              />
                            )}
                          />
                          {errors?.sections?.[sectionIndex]?.fields?.[
                            fieldIndex
                          ]?.dropdown_values?.[valueIndex]?.label && (
                            <p className="text-red-500 text-sm mt-1">
                              {
                                errors.sections?.[sectionIndex]?.fields?.[
                                  fieldIndex
                                ]?.dropdown_values?.[valueIndex]?.label?.message
                              }
                            </p>
                          )}
                        </div>
                        <div className="flex-1">
                          <Controller
                            name={`${fieldPath}.dropdown_values.${valueIndex}.value`}
                            control={control}
                            render={({ field }) => (
                              <Input
                                {...field}
                                placeholder="Option Value"
                                disabled={disabled}
                              />
                            )}
                          />
                          {errors?.sections?.[sectionIndex]?.fields?.[
                            fieldIndex
                          ]?.dropdown_values?.[valueIndex]?.value && (
                            <p className="text-red-500 text-sm mt-1">
                              {
                                errors.sections?.[sectionIndex]?.fields?.[
                                  fieldIndex
                                ]?.dropdown_values?.[valueIndex]?.value?.message
                              }
                            </p>
                          )}
                        </div>
                        {!disabled && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveDropdownValue(valueIndex)
                            }
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </button>
                        )}
                      </div>
                    )
                  )}
                  {errors?.sections?.[sectionIndex]?.fields?.[fieldIndex]
                    ?.dropdown_values && (
                    <p className="text-red-500 text-sm">
                      {
                        errors.sections?.[sectionIndex]?.fields?.[fieldIndex]
                          ?.dropdown_values?.message
                      }
                    </p>
                  )}
                  {!disabled && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleAddDropdownValue}
                    >
                      Add Option
                    </Button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      />

      {!disabled && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onRemove}
            className="text-red-500 hover:text-red-600"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Field;
