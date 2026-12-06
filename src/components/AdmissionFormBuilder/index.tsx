import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { listAcademicYears } from "@/api/services/schoolService";
import type { InputFormType, InputsGroupType } from "@/types/dynamicformTypes";
import { useQuery } from "@tanstack/react-query";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import Section from "./Section";

type AdmissionFormBuilderProps = {
  onSubmit?: (values: InputFormType) => void;
  isLoading?: boolean;
  formType?: "create" | "update";
};

const AdmissionFormBuilder: React.FC<AdmissionFormBuilderProps> = ({
  onSubmit,
  isLoading,
  formType = "create",
}) => {
  const {
    handleSubmit,
    control,
    formState: { errors },
  } = useFormContext<InputFormType>();
  const { fields, append, remove, update } = useFieldArray({
    control,
    name: "sections",
  });
  const years = useQuery({ queryKey: ["academic-years"], queryFn: listAcademicYears });

  const handleAddSection = () => {
    const sectionObj: InputsGroupType = {
      title: "",
      order: fields.length,
      is_disabled: false,
      fields: [
        {
          label: "",
          key: "",
          type: "text",
          is_required: false,
          default_value: "",
          placeholder: "",
          col: 1,
          is_disabled: false,
        },
      ],
    };

    if (formType === "update") {
      sectionObj.operation = "add";
    }

    append(sectionObj);
  };

  const handleDeleteSection = (index: number) => {
    if (formType === "update" && fields[index]?.operation !== "add") {
      const obj = { ...fields[index] };
      obj.operation = "remove";
      update(index, obj);
    } else {
      remove(index);
    }
  };

  const submit = (data: InputFormType) => {
    if (onSubmit) onSubmit(data);
  };

  return (
    <form className="flex flex-col gap-4 mt-4" onSubmit={handleSubmit(submit)}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <Controller
              name="title"
              control={control}
              render={({ field }) => (
                <Input {...field} placeholder="Form Title" />
              )}
            />
            {errors?.title && (
              <p className="text-destructive text-sm mt-1">
                {errors?.title?.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Academic year
            </label>
            <Controller
              name="target_session_id"
              control={control}
              render={({ field }) => (
                <select {...field} className="bg-background border-input h-10 w-full rounded-md border px-3 text-sm">
                  <option value="">Choose an academic year</option>
                  {field.value && !years.data?.items.some(year => year.id === field.value) && <option value={field.value}>Previous session</option>}
                  {years.data?.items.map(year => <option key={year.id} value={year.id}>{year.name}</option>)}
                </select>
              )}
            />
            {errors.target_session_id && <p className="text-destructive mt-1 text-sm">{errors.target_session_id.message}</p>}
          </div>
        </div>
        <p className="text-muted-foreground text-sm">Choose classes and open this form from the forms list after saving it.</p>
      </div>

      <div className="space-y-6">
        {fields.map((section, index) =>
          section?.operation === "remove" ? null : (
            <Section
              key={section.id}
              index={index}
              onRemove={() => handleDeleteSection(index)}
              formType={formType}
            />
          )
        )}
      </div>

      <div className="flex justify-between">
        <Button type="button" variant="outline" onClick={handleAddSection}>
          Add Section
        </Button>
        <Button type="submit" variant="secondary" disabled={isLoading}>
          {isLoading ? "Creating..." : "Create Form"}
        </Button>
      </div>
    </form>
  );
};

export default AdmissionFormBuilder;
