import type { AdmissionForm } from "@/types/admissionForm";
import type { InputFormType } from "@/types/dynamicformTypes";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { admissionFormService } from "../services/admissionFormService";

export const ADMISSION_FORMS_QUERY_KEY = ["admission-forms"];

export const useAdmissionFormApi = () => {
  const queryClient = useQueryClient();

  const forms = useQuery({
    queryKey: ADMISSION_FORMS_QUERY_KEY,
    queryFn: admissionFormService.getAll,
  });

  const createForm = useMutation<AdmissionForm, Error, InputFormType>({
    mutationFn: admissionFormService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMISSION_FORMS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["admissions", "forms"] });
      toast.success("Form created successfully");
    },
    onError: (error) => {
      toast.error("Failed to create form");
      console.error("Create form error:", error);
    },
  });

  const updateForm = useMutation<
    AdmissionForm,
    Error,
    { id: string; data: InputFormType }
  >({
    mutationFn: ({ id, data }) => admissionFormService.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({
        queryKey: [...ADMISSION_FORMS_QUERY_KEY, id],
      });
      queryClient.invalidateQueries({ queryKey: ADMISSION_FORMS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["admissions", "forms"] });
      toast.success("Form updated successfully");
    },
    onError: (error) => {
      toast.error("Failed to update form");
      console.error("Update form error:", error);
    },
  });

  const deleteForm = useMutation<void, Error, string>({
    mutationFn: admissionFormService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMISSION_FORMS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["admissions", "forms"] });
      toast.success("Form deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete form");
      console.error("Delete form error:", error);
    },
  });

  const togglePublish = useMutation<
    AdmissionForm,
    Error,
    { id: string; publish: boolean }
  >({
    mutationFn: ({ id, publish }) =>
      admissionFormService.togglePublish(id, publish),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({
        queryKey: [...ADMISSION_FORMS_QUERY_KEY, id],
      });
      queryClient.invalidateQueries({ queryKey: ADMISSION_FORMS_QUERY_KEY });
      toast.success("Form status updated successfully");
    },
    onError: (error) => {
      toast.error("Failed to update form status");
      console.error("Toggle publish error:", error);
    },
  });

  return {
    forms,
    createForm,
    updateForm,
    deleteForm,
    togglePublish,
  };
};

export const useSingleAdmissionFormApi = (id: string | undefined) => {
  return useQuery<InputFormType>({
    queryKey: [...ADMISSION_FORMS_QUERY_KEY, id],
    queryFn: () => admissionFormService.getById(id),
    enabled: !!id,
  });
};
