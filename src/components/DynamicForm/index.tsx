/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/ban-ts-comment */
import { cn } from "@/lib/utils";
import type { InputsGroupType } from "@/types/dynamicformTypes";
import {
  dynamicFormSchemaGenerator,
  mapGroupedDefaultValue,
} from "@/utils/form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { FC } from "react";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import Button from "../common/Button";
import InputGenerator from "./InputGenerator";

interface DynamicFormProps {
  inputs: InputsGroupType[];
  type: "preview" | "use";
  onSubmit?: (values: Record<string, any>) => void;
  className?: string;
  defaultValue?: any;
}

const DynamicForm: FC<DynamicFormProps> = ({
  inputs,
  type = "use",
  defaultValue,
}) => {
  const formSchema = dynamicFormSchemaGenerator(inputs);
  type FormType = z.infer<typeof formSchema>;

  const {
    handleSubmit,
    formState: { errors },
    control,
  } = useForm({
    defaultValues:
      defaultValue || mapGroupedDefaultValue<any, FormType>(inputs),
    resolver: zodResolver(formSchema),
  });

  const handleOnSubmit = (data: FormType) => {
    console.log(data, mapGroupedDefaultValue<any, FormType>(inputs), "result-");
  };

  return (
    <form onSubmit={handleSubmit(handleOnSubmit)} className="max-w-4xl mx-auto">
      {inputs.map((section, index) => (
        <div
          className="bg-card text-card-foreground rounded-lg shadow-md overflow-hidden mb-6 transition-all duration-200 hover:shadow-lg border border-border"
          key={index}
        >
          <div className="bg-muted/40 px-6 py-4 border-b border-border">
            <h3 className="text-xl font-semibold text-foreground">
              {section.title}
            </h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {section.fields.map((input) => (
                <div
                  className={cn(
                    "group relative",
                    input.col === 1 ? "md:col-span-2" : "md:col-span-1"
                  )}
                  key={input.label}
                >
                  <h5 className="text-sm font-medium mb-2 text-muted-foreground group-focus-within:text-foreground transition-colors">
                    {input.label}
                  </h5>
                  <Controller
                    name={`${section.title}.${input.key}`}
                    control={control}
                    render={({ field }) => (
                      <div className="relative">
                        <InputGenerator
                          type={input.type}
                          value={field.value || input.default_value}
                          onChange={field.onChange}
                          options={input.dropdown_values}
                          placeholder={input.placeholder}
                        />
                      </div>
                    )}
                  />
                  {/* @ts-ignore */}
                  {errors?.[section.title]?.[input.key] && (
                    <div className="text-destructive text-xs mt-2 animate-in fade-in slide-in-from-top-1">
                      {/* @ts-ignore */}
                      {errors?.[section.title]?.[input.key]?.message}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
      {type === "use" && (
        <Button
          type="submit"
          variant="secondary"
          className="w-full md:w-auto px-8 py-2 transition-all duration-200 hover:opacity-90"
        >
          Submit
        </Button>
      )}
    </form>
  );
};

export default DynamicForm;
