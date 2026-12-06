import type { AdmissionForm } from "@/types/admissionForm";
import type { InputFormType } from "@/types/dynamicformTypes";
import { apiClient } from "../clients/apiClient";

export const admissionFormService = {
  getAll: async (): Promise<AdmissionForm[]> => {
    const { data } = await apiClient.get("/admission/admission-forms");
    return data;
  },

  getById: async (id: string | undefined): Promise<InputFormType> => {
    const { data } = await apiClient.get(`/admission/admission-form/${id}`);
    return data;
  },

  create: async (formData: InputFormType): Promise<AdmissionForm> => {
    const { data } = await apiClient.post(
      "/admission/admission-forms",
      formData
    );
    return data;
  },

  update: async (
    id: string,
    formData: InputFormType
  ): Promise<AdmissionForm> => {
    const { data } = await apiClient.put(
      `/admission/admission-forms/${id}`,
      formData
    );
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/admission/admission-forms/${id}`);
  },

  togglePublish: async (
    id: string,
    publish: boolean
  ): Promise<AdmissionForm> => {
    const { data } = await apiClient.patch(
      `/admission/admission-forms/${id}/publish`,
      {
        publish_online: publish,
      }
    );
    return data;
  },
};
