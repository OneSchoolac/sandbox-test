import DynamicForm from "@/components/DynamicForm";
import type { InputFormType } from "@/types/dynamicformTypes";
import { useFormContext } from "react-hook-form";

const PreviewForm = () => {
  const { getValues } = useFormContext<InputFormType>();
  const formData = getValues();

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-semibold">{formData.title}</h1>
      </div>
      <DynamicForm inputs={formData.sections} type="preview" />
    </div>
  );
};

export default PreviewForm;
