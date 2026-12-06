import { useAdmissionFormApi } from "@/api/hooks/useAdmissionFormApi";
import AdmissionFormBuilder from "@/components/AdmissionFormBuilder";
import type { InputFormType } from "@/types/dynamicformTypes";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { admissionFormCreationSchema } from "../../utils";
import { mapModifiedFields } from "./utils";

type UpdateFormProps = {
  data?: InputFormType;
};

const UpdateForm: React.FC<UpdateFormProps> = ({ data }) => {
  const methods = useForm({
    defaultValues: data,
    resolver: zodResolver(admissionFormCreationSchema),
  });
  const { updateForm } = useAdmissionFormApi();

  const handleUpdateForm = (formData: InputFormType) => {
    if (!data?.id) return;
    const modifiedFields: InputFormType = mapModifiedFields(data, formData);
    updateForm.mutate({ id: data.id, data: modifiedFields });
  };

  return (
    <FormProvider {...methods}>
      <AdmissionFormBuilder formType="update" onSubmit={handleUpdateForm} />
    </FormProvider>
  );
};

export default UpdateForm;
