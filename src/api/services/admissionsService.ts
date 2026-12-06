import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";
export type Application = {
  id: string; application_number: string; status: string; submitted_at: string;
  responses: Record<string, unknown>;
  form_id: string; form_source: FormSource; form_title: string; form_version: number | null;
};
export type ApplicationDetail = Application & {
  form_snapshot: { title?: string; sections?: { title: string; fields: { key: string; label: string; type: string; required?: boolean; options?: { label: string; value: string }[] }[] }[] };
  events: { action: string; from_status: string | null; to_status: string | null; reason: string | null; created_at: string }[];
};
export type AdmissionStatus = { code: string; label: string; is_terminal: boolean };
export type FormSource = "legacy" | "template";
export type AdmissionCatalogItem = {
  id: string; source: FormSource; title: string; classes: string[];
  available_classes: string[]; is_open: boolean; version: number | null;
  application_count: number; available: boolean;
};
export type AssignedTemplate = {
  id: string; title: string; version: number; classes: string[];
  sections: import("@/types/formBuilder").FormSectionDef[];
  settings: import("@/types/formBuilder").FormSettings;
};
const base = "/admission";
export const listAdmissionForms = () => call<{ items: AdmissionCatalogItem[] }>(apiClient.get(`${base}/forms`));
export const getAssignedTemplate = (id: string) => call<AssignedTemplate>(apiClient.get(`${base}/forms/template/${id}`));
export const setFormAvailability = (source: FormSource, id: string, classes: string[], isOpen: boolean) =>
  call<{ id: string; source: FormSource; classes: string[]; is_open: boolean }>(apiClient.put(`${base}/forms/${source}/${id}/availability`, { classes, is_open: isOpen }));
export const listApplications = (page: number, status?: string, form?: { source: FormSource; id: string }) => call<{ items: Application[]; total: number }>(apiClient.get(`${base}/applications`, { params: { page, page_size: 20, status: status || undefined, form_id: form?.id, form_source: form?.source } }));
export const getApplication = (id: string) => call<ApplicationDetail>(apiClient.get(`${base}/applications/${id}`));
export const listStatuses = () => call<{ items: AdmissionStatus[] }>(apiClient.get(`${base}/statuses`));
export const updateApplication = (id: string, responses: Record<string, unknown>, reason: string) => call(apiClient.patch(`${base}/applications/${id}`, { responses, reason }));
export const changeApplicationStatus = (id: string, status: string, reason: string) => call(apiClient.post(`${base}/applications/${id}/status`, { status, reason: reason || null }));
export const listApplicationNotes = (id: string) => call<{ items: { body: string; created_at: string }[] }>(apiClient.get(`${base}/applications/${id}/notes`));
export const addApplicationNote = (id: string, body: string) => call(apiClient.post(`${base}/applications/${id}/notes`, { body }));
export const convertApplication = (id: string, body: { academic_year_id: string; class_section_id: string; admission_number: string; roll_number: number | null }) => call<{ student_id: string }>(apiClient.post(`${base}/applications/${id}/convert-to-student`, body));
