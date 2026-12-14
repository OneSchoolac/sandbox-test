import type {
  SubjectChoiceForm,
  SubjectChoices,
} from "./admissionPublicService";
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";
export type Application = {
  id: string;
  application_number: string;
  status: string;
  submitted_at: string;
  /** Latest history event (status, edit, fee, enrolment), else `submitted_at`. */
  updated_at: string;
  responses: Record<string, unknown>;
  form_id: string;
  form_source: FormSource;
  form_title: string;
  form_version: number | null;
  class_name?: string | null;
  scheduled_at?: string | null;
  venue?: string | null;
  fee_paid?: boolean;
  purpose?: ApplicationPurpose;
  /** Re-admissions (PRD 12 §4.5): the current student and the class they leave. */
  student?: {
    id: string;
    name: string;
    admission_number: string | null;
    from: string;
    roll_number: number | null;
    decision: string | null;
    /** False: no year-end decision yet; applied on a passed annual result. */
    decided?: boolean;
  } | null;
};
/** Admission of a new applicant, or re-admission of a current student (PRD 12). */
export type ApplicationPurpose = "admission" | "readmission";
/** A photo/document answer, as stored by the public submit (pilot D3). */
export type FileAnswer = { file_id: string; name: string };
export type ApplicationDocument = {
  id: string;
  name: string;
  content_type: string;
  size: string;
  url: string;
  label: string | null;
};
export type ApplicationFee =
  | { paid: false }
  | {
      paid: true;
      paid_at: string;
      amount: string | null;
      method: FeeMethod;
      receipt_no: string | null;
    };
export type FeeMethod = "cash" | "bkash" | "nagad" | "bank" | "other";
export type ApplicationMessage = {
  kind: string;
  status: "queued" | "sent" | "failed" | "skipped";
  error: string | null;
  body: string;
  created_at: string;
  sent_at: string | null;
};
export type StatusNotification = {
  queued: number;
  skipped: Record<string, number>;
};
export type ApplicationDetail = Application & {
  form_snapshot: {
    title?: string;
    sections?: {
      title: string;
      fields: {
        key: string;
        label: string;
        type: string;
        required?: boolean;
        options?: { label: string; value: string }[];
      }[];
    }[];
  };
  events: {
    action: string;
    from_status: string | null;
    to_status: string | null;
    reason: string | null;
    created_at: string;
    schedule?: { scheduled_at: string | null; venue: string | null } | null;
  }[];
  documents?: ApplicationDocument[];
  fee?: ApplicationFee;
  messages?: ApplicationMessage[];
};
export type ApplicationFilters = {
  purpose?: ApplicationPurpose;
  status?: string;
  form?: { source: FormSource; id: string };
  q?: string;
  scheduledOn?: string;
  fee?: "paid" | "unpaid";
};
export type ApplicationSort =
  | "submitted_at"
  | "-submitted_at"
  | "updated_at"
  | "-updated_at";
export type ApplicationPage = {
  items: Application[];
  total: number;
  page: number;
  page_size: number;
  status_counts: Record<string, number>;
};
export type Schedule = { scheduled_at: string | null; venue: string | null };
export type AdmissionStatus = {
  code: string;
  label: string;
  is_terminal: boolean;
};
export type FormSource = "legacy" | "template";
export type AdmissionCatalogItem = {
  id: string;
  source: FormSource;
  title: string;
  classes: string[];
  available_classes: string[];
  is_open: boolean;
  version: number | null;
  application_count: number;
  available: boolean;
  /** Open and inside the optional window (pilot D11). */
  accepting?: boolean;
  opens_at?: string | null;
  closes_at?: string | null;
  /** The year applicants are admitted into. */
  academic_year_id: string | null;
  /** Re-admission forms are for current students (PRD 12 §4.5). */
  purpose?: ApplicationPurpose;
};
export type FormAvailabilityInput = {
  classes: string[];
  is_open: boolean;
  academic_year_id: string | null;
  opens_at?: string | null;
  closes_at?: string | null;
};
export type AssignedTemplate = {
  id: string;
  title: string;
  version: number;
  classes: string[];
  sections: import("@/types/formBuilder").FormSectionDef[];
  settings: import("@/types/formBuilder").FormSettings;
};
const base = "/admission";
export const listAdmissionForms = () =>
  call<{ items: AdmissionCatalogItem[] }>(apiClient.get(`${base}/forms`));
export const getAssignedTemplate = (id: string) =>
  call<AssignedTemplate>(apiClient.get(`${base}/forms/template/${id}`));
export const setFormAvailability = (
  source: FormSource,
  id: string,
  body: FormAvailabilityInput
) =>
  call<{ id: string; source: FormSource; classes: string[]; is_open: boolean }>(
    apiClient.put(`${base}/forms/${source}/${id}/availability`, body)
  );
export const purgeFormFiles = (source: FormSource, id: string) =>
  call<{ deleted: number; storage_errors: number }>(
    apiClient.post(`${base}/forms/${source}/${id}/purge-files`)
  );
const filterParams = (filters: ApplicationFilters) => ({
  purpose: filters.purpose,
  status: filters.status || undefined,
  form_id: filters.form?.id,
  form_source: filters.form?.source,
  q: filters.q || undefined,
  scheduled_on: filters.scheduledOn || undefined,
  fee: filters.fee,
});
export const listApplications = (
  page: number,
  filters: ApplicationFilters = {},
  pageSize = 20,
  sort: ApplicationSort = "-submitted_at"
) =>
  call<ApplicationPage>(
    apiClient.get(`${base}/applications`, {
      params: { page, page_size: pageSize, sort, ...filterParams(filters) },
    })
  );
/** Place re-admitted students, earliest application first, next free roll each (PRD 12 §4.5). */
export type ReadmissionPlacement =
  | { placeable: false; reason: string }
  | {
      placeable: true;
      reason: null;
      /** False: placed on a passed annual result; placing records the promotion. */
      decided: boolean;
      next_class: { id: string; name: string };
      target_year: { id: string; name: string };
      sections: { id: string; label: string; next_roll: number }[];
      section_id: string;
    };
/** What placing one re-admission will do (same student; new section + roll). */
export const getReadmissionPlacement = (applicationId: string) =>
  call<ReadmissionPlacement>(
    apiClient.get(`${base}/readmissions/${applicationId}/placement`)
  );
export const placeReadmissions = (
  applicationIds: string[],
  classSectionId?: string,
  rollNumber?: number
) =>
  call<{
    placed: number;
    items: {
      application_id: string;
      student_id: string;
      placement: string;
      roll_number: number;
    }[];
    errors: string[];
  }>(
    apiClient.post(`${base}/readmissions/place`, {
      application_ids: applicationIds,
      class_section_id: classSectionId ?? null,
      roll_number: rollNumber ?? null,
    })
  );
/** CSV of every application matching the filters (pilot D13). */
export const exportApplications = (filters: ApplicationFilters) =>
  call<Blob>(
    apiClient.get(`${base}/applications/export.csv`, {
      params: filterParams(filters),
      responseType: "blob",
    })
  );
/** PRD 11 step 3: the applied-for class's choices, as the family or office left them. */
export type ApplicationSubjects = {
  class_level_id: string | null;
  form: SubjectChoiceForm | null;
  group: string | null;
  religion?: string | null;
  picks: Record<string, string[]>;
  /** Choices still to make (group or slot names). */
  missing: string[];
};
export const getApplicationSubjects = (id: string) =>
  call<ApplicationSubjects>(
    apiClient.get(`${base}/applications/${id}/subjects`)
  );
export const setApplicationSubjects = (id: string, choices: SubjectChoices) =>
  call<ApplicationSubjects>(
    apiClient.put(`${base}/applications/${id}/subjects`, {
      subject_choices: choices,
    })
  );
export const getApplication = (id: string) =>
  call<ApplicationDetail>(apiClient.get(`${base}/applications/${id}`));
export const listStatuses = () =>
  call<{ items: AdmissionStatus[] }>(apiClient.get(`${base}/statuses`));
export const updateApplication = (
  id: string,
  responses: Record<string, unknown>,
  reason: string
) => call(apiClient.patch(`${base}/applications/${id}`, { responses, reason }));
export const changeApplicationStatus = (
  id: string,
  status: string,
  reason: string,
  schedule: Schedule = { scheduled_at: null, venue: null }
) =>
  call<{ notification: StatusNotification }>(
    apiClient.post(`${base}/applications/${id}/status`, {
      status,
      reason: reason || null,
      ...schedule,
    })
  );
export const bulkApplicationStatus = (
  ids: string[],
  status: string,
  schedule: Schedule = { scheduled_at: null, venue: null }
) =>
  call<{ updated: number; notification: StatusNotification }>(
    apiClient.post(`${base}/applications/bulk-status`, {
      application_ids: ids,
      status,
      ...schedule,
    })
  );
export const recordApplicationFee = (
  id: string,
  body: {
    paid: boolean;
    amount?: number | null;
    method?: FeeMethod | null;
    receipt_no?: string | null;
  }
) =>
  call<{ fee: ApplicationFee }>(
    apiClient.put(`${base}/applications/${id}/fee`, body)
  );
/** Mark many form fees paid with one amount and method; already-paid rows are left as they are. */
export const bulkApplicationFee = (
  ids: string[],
  body: { amount: number | null; method: FeeMethod; receipt_no: string | null }
) =>
  call<{ updated: number; already_paid: number }>(
    apiClient.post(`${base}/applications/bulk-fee`, {
      application_ids: ids,
      ...body,
    })
  );
export const listApplicationNotes = (id: string) =>
  call<{ items: { body: string; created_at: string }[] }>(
    apiClient.get(`${base}/applications/${id}/notes`)
  );
export const addApplicationNote = (id: string, body: string) =>
  call(apiClient.post(`${base}/applications/${id}/notes`, { body }));
export const convertApplication = (
  id: string,
  body: {
    academic_year_id: string;
    class_section_id: string;
    admission_number: string | null;
    roll_number: number | null;
  }
) =>
  call<{ student_id: string }>(
    apiClient.post(`${base}/applications/${id}/convert-to-student`, body)
  );
export type BulkEnrollItem = {
  application_id: string;
  admission_number: string | null;
  roll_number: number | null;
};
export type BulkEnrollResult = {
  enrolled: {
    application_id: string;
    application_number: string;
    student_id: string;
    enrollment_id: string;
  }[];
  failed: {
    application_id: string;
    application_number: string;
    error: string;
    message: string;
  }[];
};
/** Enroll accepted applicants into one section; each applicant succeeds or fails on its own. */
export const bulkConvertApplications = (body: {
  academic_year_id: string;
  class_section_id: string;
  students: BulkEnrollItem[];
}) =>
  call<BulkEnrollResult>(
    apiClient.post(`${base}/applications/bulk-convert`, body)
  );
