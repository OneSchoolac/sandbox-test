import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";
export type Application = {
  id: string; application_number: string; status: string; submitted_at: string;
  responses: Record<string, unknown>;
  form_id: string; form_source: FormSource; form_title: string; form_version: number | null;
  class_name?: string | null; scheduled_at?: string | null; venue?: string | null; fee_paid?: boolean;
};
/** A photo/document answer, as stored by the public submit (pilot D3). */
export type FileAnswer = { file_id: string; name: string };
export type ApplicationDocument = { id: string; name: string; content_type: string; size: string; url: string; label: string | null };
export type ApplicationFee = { paid: false } | { paid: true; paid_at: string; amount: string | null; method: FeeMethod; receipt_no: string | null };
export type FeeMethod = "cash" | "bkash" | "nagad" | "bank" | "other";
export type ApplicationMessage = { kind: string; status: "queued" | "sent" | "failed" | "skipped"; error: string | null; body: string; created_at: string; sent_at: string | null };
export type StatusNotification = { queued: number; skipped: Record<string, number> };
export type ApplicationDetail = Application & {
  form_snapshot: { title?: string; sections?: { title: string; fields: { key: string; label: string; type: string; required?: boolean; options?: { label: string; value: string }[] }[] }[] };
  events: { action: string; from_status: string | null; to_status: string | null; reason: string | null; created_at: string; schedule?: { scheduled_at: string | null; venue: string | null } | null }[];
  documents?: ApplicationDocument[]; fee?: ApplicationFee; messages?: ApplicationMessage[];
};
export type ApplicationFilters = { status?: string; form?: { source: FormSource; id: string }; q?: string; scheduledOn?: string; fee?: "paid" | "unpaid" };
export type ApplicationPage = { items: Application[]; total: number; page: number; page_size: number; status_counts: Record<string, number> };
export type Schedule = { scheduled_at: string | null; venue: string | null };
export type AdmissionStatus = { code: string; label: string; is_terminal: boolean };
export type FormSource = "legacy" | "template";
export type AdmissionCatalogItem = {
  id: string; source: FormSource; title: string; classes: string[];
  available_classes: string[]; is_open: boolean; version: number | null;
  application_count: number; available: boolean;
  /** Open and inside the optional window (pilot D11). */
  accepting?: boolean; opens_at?: string | null; closes_at?: string | null;
};
export type AssignedTemplate = {
  id: string; title: string; version: number; classes: string[];
  sections: import("@/types/formBuilder").FormSectionDef[];
  settings: import("@/types/formBuilder").FormSettings;
};
const base = "/admission";
export const listAdmissionForms = () => call<{ items: AdmissionCatalogItem[] }>(apiClient.get(`${base}/forms`));
export const getAssignedTemplate = (id: string) => call<AssignedTemplate>(apiClient.get(`${base}/forms/template/${id}`));
export const setFormAvailability = (source: FormSource, id: string, classes: string[], isOpen: boolean, window: { opens_at?: string | null; closes_at?: string | null } = {}) =>
  call<{ id: string; source: FormSource; classes: string[]; is_open: boolean }>(apiClient.put(`${base}/forms/${source}/${id}/availability`, { classes, is_open: isOpen, ...window }));
export const purgeFormFiles = (source: FormSource, id: string) => call<{ deleted: number; storage_errors: number }>(apiClient.post(`${base}/forms/${source}/${id}/purge-files`));
const filterParams = (filters: ApplicationFilters) => ({ status: filters.status || undefined, form_id: filters.form?.id, form_source: filters.form?.source, q: filters.q || undefined, scheduled_on: filters.scheduledOn || undefined, fee: filters.fee });
export const listApplications = (page: number, filters: ApplicationFilters = {}, pageSize = 20) => call<ApplicationPage>(apiClient.get(`${base}/applications`, { params: { page, page_size: pageSize, ...filterParams(filters) } }));
/** CSV of every application matching the filters (pilot D13). */
export const exportApplications = (filters: ApplicationFilters) => call<Blob>(apiClient.get(`${base}/applications/export.csv`, { params: filterParams(filters), responseType: "blob" }));
export const getApplication = (id: string) => call<ApplicationDetail>(apiClient.get(`${base}/applications/${id}`));
export const listStatuses = () => call<{ items: AdmissionStatus[] }>(apiClient.get(`${base}/statuses`));
export const updateApplication = (id: string, responses: Record<string, unknown>, reason: string) => call(apiClient.patch(`${base}/applications/${id}`, { responses, reason }));
export const changeApplicationStatus = (id: string, status: string, reason: string, schedule: Schedule = { scheduled_at: null, venue: null }) => call<{ notification: StatusNotification }>(apiClient.post(`${base}/applications/${id}/status`, { status, reason: reason || null, ...schedule }));
export const bulkApplicationStatus = (ids: string[], status: string, schedule: Schedule = { scheduled_at: null, venue: null }) => call<{ updated: number; notification: StatusNotification }>(apiClient.post(`${base}/applications/bulk-status`, { application_ids: ids, status, ...schedule }));
export const recordApplicationFee = (id: string, body: { paid: boolean; amount?: number | null; method?: FeeMethod | null; receipt_no?: string | null }) => call<{ fee: ApplicationFee }>(apiClient.put(`${base}/applications/${id}/fee`, body));
export const listApplicationNotes = (id: string) => call<{ items: { body: string; created_at: string }[] }>(apiClient.get(`${base}/applications/${id}/notes`));
export const addApplicationNote = (id: string, body: string) => call(apiClient.post(`${base}/applications/${id}/notes`, { body }));
export const convertApplication = (id: string, body: { academic_year_id: string; class_section_id: string; admission_number: string; roll_number: number | null }) => call<{ student_id: string }>(apiClient.post(`${base}/applications/${id}/convert-to-student`, body));
