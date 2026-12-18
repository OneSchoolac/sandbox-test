// Owner console API (`/platform/*`, docs/adr/0001). Plain request functions;
// failures throw `ApiError` (see `call`). Shapes mirror the backend services in
// `oneschool-dashboard-backend/src/application/services/platform/`.
import type { AttendanceAdoption } from "./attendanceService";
import type {
  FormSectionDef,
  FormSettings,
  FormLevel,
} from "@/types/formBuilder";
import type { InstituteType } from "@/pages/Institutes/InstitutesPage/type";
import { apiClient } from "../clients/apiClient";
import { isAxiosError } from "axios";
import { call, toApiError } from "./identityService";
import type {
  AdmissionCatalogItem,
  FormAvailabilityInput,
  FormSource,
} from "./admissionsService";
import type {
  ApiAcademicYear,
  ApiClassLevel,
  ApiSection,
} from "./schoolService";
import type { LoginRow } from "./usersService";

// ------------------------------------------------------------------ shared

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

export type ApiFile = {
  id: string;
  name: string;
  content_type: string;
  size_bytes: number;
  size: string;
  /** Signed, valid for ~5 minutes. */
  url: string;
};

export type FilePurpose =
  | "institute_logo"
  | "institute_document"
  | "payment_receipt";

export type ApiPlan = {
  code: "free" | "trial" | "basic" | "standard" | "premium";
  label: string;
  summary: string;
  price: number | null;
  is_paid: boolean;
  trial_days: number | null;
  teacher_seats: number | null;
  admin_seats: number | null;
};

export const listPlans = () =>
  call<ApiPlan[]>(apiClient.get("/platform/plans"));

/** Upload once, then attach by id (docs/adr/0005). */
export function uploadFile(
  file: File,
  purpose: FilePurpose,
  instituteId?: string
) {
  const body = new FormData();
  body.append("file", file);
  body.append("purpose", purpose);
  const path = instituteId
    ? `/platform/institutes/${instituteId}/files`
    : "/platform/files";
  return call<ApiFile>(
    apiClient.post(path, body, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  );
}

/** Save a CSV response as a download. */
export async function downloadCsv(
  path: string,
  params: object,
  filename: string
) {
  let blob: Blob;
  try {
    blob = (await apiClient.get<Blob>(path, { params, responseType: "blob" }))
      .data;
  } catch (err) {
    // With responseType "blob" the JSON error body arrives as a Blob too.
    if (isAxiosError(err) && err.response?.data instanceof Blob) {
      try {
        err.response.data = JSON.parse(await err.response.data.text());
      } catch {
        /* not JSON: keep the generic error */
      }
    }
    throw toApiError(err);
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// ------------------------------------------------------------------ institutes

export type RenewalState = "upcoming" | "trial" | "overdue" | "expired";
export type InstituteStatus = "active" | "trial" | "suspended";
export type FeatureKey =
  | "admission"
  | "results"
  | "users"
  | "notices"
  | "studentDashboard"
  | "guardianDashboard"
  | "attendance"
  | "resultPolicy";

export type ApiInstituteRow = {
  id: string;
  slug: string;
  name: string;
  eiin: string | null;
  district: string | null;
  division: string | null;
  status: InstituteStatus;
  plan: ApiPlan["code"];
  /** Students on the roll (not archived). */
  students: number;
  teachers: number;
  staff: number;
  online_now: number;
  renewal_date: string | null;
  renewal_note: string;
  renewal_state: RenewalState;
  due: number | null;
  subscription_on: boolean;
};

export type ApiInstitute = ApiInstituteRow & {
  type: InstituteType;
  address: string | null;
  principal: string | null;
  principal_phone: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
  admin_name: string | null;
  admin_email: string | null;
  admin_password_changed_at: string | null;
  admin_membership_id: string | null;
  joined: string;
  logo: ApiFile | null;
  features: Record<FeatureKey, boolean>;
  plan_label: string;
  suspended_reason: string | null;
  suspended_note: string | null;
  suspended_at: string | null;
  support_access: boolean;
  /** Attendance adoption (#55, AT-O-17): counts and the fine mode, no student data. */
  attendance: AttendanceAdoption;
};

export type InstituteListParams = {
  q?: string;
  status?: string;
  division?: string;
  plan?: string;
  page?: number;
  page_size?: number;
};

export type InstitutesPage = Page<ApiInstituteRow> & {
  counts: {
    status: Partial<Record<InstituteStatus | "all", number>>;
    division: { division: string; count: number }[];
    plan: Partial<Record<ApiPlan["code"], number>>;
  };
};

export const listInstitutes = (params: InstituteListParams) =>
  call<InstitutesPage>(apiClient.get("/platform/institutes", { params }));

export type InstituteKpis = {
  active_institutes: number;
  total_institutes: number;
  joined_this_month: number;
  students: number;
  exams: number;
  teachers: number;
  staff: number;
  online_now: number;
  documents: number;
};

export const getInstituteKpis = () =>
  call<InstituteKpis>(apiClient.get("/platform/institutes/kpis"));

export type ApiActivity = {
  id: string;
  name: string;
  initials: string;
  role: string;
  action: string;
  institute: string | null;
  device: string | null;
  time: string;
  at: string;
};

export const getActivity = (limit = 6) =>
  call<ApiActivity[]>(
    apiClient.get("/platform/institutes/activity", { params: { limit } })
  );

export type ApiFeatureUsage = {
  key: FeatureKey;
  feature: string;
  institutes: number;
  percent: number;
};

export const getFeatureUsage = () =>
  call<ApiFeatureUsage[]>(apiClient.get("/platform/institutes/feature-usage"));

export const getInstitute = (id: string) =>
  call<ApiInstitute>(apiClient.get(`/platform/institutes/${id}`));

export type InstituteCreateBody = {
  name: string;
  eiin: string;
  type: ApiInstitute["type"];
  division: string;
  district: string;
  address: string;
  phone?: string;
  email?: string;
  principal_name: string;
  principal_phone?: string;
  admin: { name: string; email: string; phone?: string };
  send_link: boolean;
  plan: "free" | "basic" | "standard" | "premium";
  trial: boolean;
  features: Partial<Record<FeatureKey, boolean>>;
  note?: string;
  logo_file_id?: string;
};

export type InstituteCreated = ApiInstitute & {
  admin: { sent_to?: string[]; invite_url?: string };
  invoice: string | null;
};

export const createInstitute = (body: InstituteCreateBody) =>
  call<InstituteCreated>(apiClient.post("/platform/institutes", body));

export type InstitutePatchBody = Partial<{
  name: string;
  eiin: string;
  type: ApiInstitute["type"];
  division: string;
  district: string;
  address: string;
  principal_name: string;
  principal_phone: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
  logo_file_id: string | null;
}>;

export const patchInstitute = (id: string, body: InstitutePatchBody) =>
  call<ApiInstitute>(apiClient.patch(`/platform/institutes/${id}`, body));

export const putFeatures = (
  id: string,
  features: Partial<Record<FeatureKey, boolean>>
) =>
  call<{ features: Record<FeatureKey, boolean> }>(
    apiClient.put(`/platform/institutes/${id}/features`, { features })
  );

export type SuspendReason =
  | "overdue"
  | "requested"
  | "contract_ended"
  | "other";

export const suspendInstitute = (
  id: string,
  body: { reason: SuspendReason; note?: string }
) =>
  call<ApiInstitute & { sessions_ended: number }>(
    apiClient.post(`/platform/institutes/${id}/suspend`, body)
  );

export const resumeInstitute = (id: string) =>
  call<ApiInstitute>(apiClient.post(`/platform/institutes/${id}/resume`));

export type PaidPlan = "basic" | "standard" | "premium";

export type PlanQuote = {
  kind: "upgrade" | "downgrade" | "first_year" | "none";
  amount: number;
  days_left: number | null;
  period_days: number | null;
  from_plan: string;
  to_plan: string;
  renewal_date: string | null;
};

export const getPlanQuote = (id: string, plan: PaidPlan) =>
  call<PlanQuote>(
    apiClient.get(`/platform/institutes/${id}/plan-quote`, { params: { plan } })
  );

export type PlanChanged = {
  when: "now" | "renewal";
  effective_on: string;
  invoice: {
    id: string;
    number: string;
    amount: number;
    due_on: string;
  } | null;
  credit: number | null;
  institute: ApiInstitute;
};

export const changePlan = (
  id: string,
  plan: PaidPlan,
  when: "now" | "renewal"
) =>
  call<PlanChanged>(
    apiClient.post(`/platform/institutes/${id}/plan`, { plan, when })
  );

export const exportInstitutes = (
  params: Omit<InstituteListParams, "page" | "page_size"> & {
    columns: string[];
  }
) =>
  downloadCsv(
    "/platform/institutes/export",
    { ...params, columns: params.columns.join(",") },
    "institutes.csv"
  );

export type InstituteOverview = {
  roles: Record<"admin" | "teacher" | "staff" | "student" | "guardian", number>;
  logins: { date: string; label: string; logins: number }[];
  usage: { action: string; label: string; count: number; users: number }[];
  activity: ApiActivity[];
};

export type ApiLoginRow = LoginRow & {
  membership_id: string;
  name: string;
  email: string;
  role: "admin" | "teacher" | "student" | "guardian" | "staff";
};

export const listInstituteLogins = (
  id: string,
  params: { from?: string; role?: string; q?: string; page_size?: number }
) =>
  call<Page<ApiLoginRow>>(
    apiClient.get(`/platform/institutes/${id}/logins`, { params })
  );

export const listInstituteSubjects = (id: string) =>
  call<{ id: string; code: string; name: string; level: string }[]>(
    apiClient.get(`/platform/institutes/${id}/subjects`)
  );

/** Detail › Departments: the Admin's class structure for the current year. */
export type ApiDepartmentClass = {
  id: string;
  name: string;
  sections: number;
  students: number;
  class_teachers: string[];
};

export type ApiDepartment = {
  /** `null` groups the class levels that have no department. */
  id: string | null;
  name: string | null;
  code: string | null;
  students: number;
  teachers: number | null;
  head: string | null;
  classes: ApiDepartmentClass[];
};

export type InstituteDepartments = {
  academic_year: { id: string; name: string } | null;
  items: ApiDepartment[];
};

export const getInstituteDepartments = (id: string) =>
  call<InstituteDepartments>(
    apiClient.get(`/platform/institutes/${id}/departments`)
  );

export const getInstituteOverview = (id: string) =>
  call<InstituteOverview>(apiClient.get(`/platform/institutes/${id}/overview`));

export type ApiDocument = {
  id: string;
  category: string;
  name: string;
  uploaded: string;
  expires: string | null;
  no_expiry: boolean;
  size: string;
  status: "verified" | "expiring" | "pending" | "rejected";
  status_label: string;
  review_note: string | null;
  file: ApiFile;
};

export const listDocuments = (id: string) =>
  call<ApiDocument[]>(apiClient.get(`/platform/institutes/${id}/documents`));

export const addDocument = (
  id: string,
  body: {
    file_id: string;
    category: string;
    name: string;
    expires_on: string | null;
  }
) =>
  call<ApiDocument[]>(
    apiClient.post(`/platform/institutes/${id}/documents`, body)
  );

export const reviewDocument = (
  id: string,
  documentId: string,
  body: { status: "verified" | "rejected"; note?: string }
) =>
  call<ApiDocument[]>(
    apiClient.post(
      `/platform/institutes/${id}/documents/${documentId}/review`,
      body
    )
  );

export const archiveDocument = (id: string, documentId: string) =>
  call<void>(
    apiClient.delete(`/platform/institutes/${id}/documents/${documentId}`)
  );

// ------------------------------------------------------------------ billing

export type ApiInvoiceRow = {
  id: string;
  invoice: string;
  kind: "first_year" | "renewal" | "upgrade" | "adjustment";
  description: string;
  issued_on: string;
  due_on: string;
  date: string;
  amount: number;
  paid: number;
  owed: number;
  status: "upcoming" | "overdue" | "paid" | "void";
  method: PaymentMethod | null;
  void_reason: string | null;
};

export type ApiSubscription = {
  id: string;
  plan: string;
  plan_label: string;
  price: number;
  period_start: string;
  period_end: string;
  status: "trial" | "active" | "ended" | "cancelled";
  elapsed_percent: number;
  scheduled_plan: string | null;
  scheduled_plan_label: string | null;
};

export type InstituteBilling = {
  subscription: ApiSubscription | null;
  next_subscription: ApiSubscription | null;
  invoices: ApiInvoiceRow[];
  paid_since_joining: number;
  payments_count: number;
  last_payment: { at: string; amount: number; method: PaymentMethod } | null;
  credit_balance: number;
  credit_entries: {
    id: number;
    kind: "payment" | "applied" | "downgrade" | "void_release" | "adjustment";
    amount: number;
    invoice: string | null;
    note: string | null;
    at: string;
  }[];
};

export const getInstituteBilling = (id: string) =>
  call<InstituteBilling>(apiClient.get(`/platform/institutes/${id}/billing`));

export type RenewalQuote = {
  plan: string;
  plan_label: string;
  amount: number;
  period_start: string;
  period_end: string;
  due_on: string;
  description: string;
  scheduled: boolean;
};

export const getRenewalQuote = (id: string) =>
  call<RenewalQuote>(
    apiClient.get(`/platform/institutes/${id}/invoices/renewal-quote`)
  );

export type InvoiceCreateBody = {
  kind: "renewal" | "adjustment";
  amount?: number;
  due_on?: string;
  description?: string;
};

export const raiseInvoice = (id: string, body: InvoiceCreateBody) =>
  call<{ id: string; number: string; amount: number; due_on: string }>(
    apiClient.post(`/platform/institutes/${id}/invoices`, body)
  );

export const voidInvoice = (invoiceId: string, reason: string) =>
  call<{ id: string; number: string }>(
    apiClient.post(`/platform/invoices/${invoiceId}/void`, { reason })
  );

export const applyCredit = (invoiceId: string, amount?: number) =>
  call<{
    number: string;
    applied: number;
    owed: number;
    credit_balance: number;
  }>(
    apiClient.post(`/platform/invoices/${invoiceId}/apply-credit`, { amount })
  );

export type PaymentMethod = "bank" | "bkash" | "nagad" | "cash";
export type PaymentStatus = "paid" | "verifying" | "failed";

export type PaymentsSummary = {
  as_of: string;
  month_label: string;
  previous_month_label: string;
  collected_this_month: number;
  collected_last_month: number;
  collected_change_percent: number | null;
  outstanding: number;
  outstanding_institutes: number;
  overdue_institutes: number;
  oldest_overdue_days: number;
  renewing_in_30_days: number;
  renewing_expected: number;
  verifying: number;
  monthly: { month: string; label: string; amount: number; payments: number }[];
};

export const getPaymentsSummary = () =>
  call<PaymentsSummary>(apiClient.get("/platform/payments/summary"));

export type ApiDueItem = {
  id: string;
  institute_id: string;
  institute: string;
  district: string | null;
  plan: string;
  amount: number;
  due_date: string;
  days_late: number;
  invoice: string;
  invoice_id: string;
  invoices: number;
  last_reminder: string | null;
};

export const getDue = () =>
  call<{ items: ApiDueItem[]; counts: Record<string, number> }>(
    apiClient.get("/platform/payments/due", { params: { filter: "all" } })
  );

export type ApiPayment = {
  id: string;
  invoice: string | null;
  invoice_id: string | null;
  institute: string;
  institute_id: string;
  date: string;
  time: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  description: string;
  transaction_id: string | null;
  sender_number: string | null;
};

export type ApiPaymentDetail = ApiPayment & {
  received_at: string;
  note: string | null;
  receipt: ApiFile | null;
  receipt_name: string | null;
  failure_reason: string | null;
  allocations: { invoice: string; amount: number }[];
  credit_left: number | null;
  timeline: {
    event: string;
    at: string;
    by: string | null;
    reason?: string | null;
  }[];
};

export type PaymentListParams = {
  q?: string;
  status?: PaymentStatus;
  method?: PaymentMethod;
  from?: string;
  to?: string;
  page?: number;
  page_size?: number;
};

export const listPayments = (params: PaymentListParams) =>
  call<Page<ApiPayment> & { counts: Record<string, number> }>(
    apiClient.get("/platform/payments", { params })
  );

export const getPayment = (id: string) =>
  call<ApiPaymentDetail>(apiClient.get(`/platform/payments/${id}`));

export type PaymentCreateBody = {
  institute_id: string;
  target: "latest" | "advance";
  amount: number;
  date: string;
  method: PaymentMethod;
  transaction_id?: string;
  sender_number?: string;
  receipt_file_id?: string;
  note?: string;
  mark_paid: boolean;
};

export const recordPayment = (body: PaymentCreateBody) =>
  call<ApiPaymentDetail>(apiClient.post("/platform/payments", body));

export const verifyPayment = (id: string) =>
  call<ApiPaymentDetail>(apiClient.post(`/platform/payments/${id}/verify`));

export const failPayment = (id: string, reason: string) =>
  call<ApiPaymentDetail>(
    apiClient.post(`/platform/payments/${id}/fail`, { reason })
  );

export const exportPayments = (params: {
  from?: string;
  to?: string;
  statuses: PaymentStatus[];
}) =>
  downloadCsv(
    "/platform/payments/export",
    { from: params.from, to: params.to, status: params.statuses.join(",") },
    `payments-${params.from ?? "start"}-to-${params.to ?? "today"}.csv`
  );

// ------------------------------------------------------------------ notices

export type NoticeBody = {
  institute_ids: string[];
  kind: "general" | "reminder" | "urgent";
  channels: ("email" | "sms")[];
  recipients?: ("principal" | "admin")[];
  subject?: string;
  body: string;
};

export const sendNotice = (body: NoticeBody) =>
  call<{
    id: string;
    institutes: number;
    deliveries: number;
    unreachable: string[];
  }>(apiClient.post("/platform/notices", body));

// ------------------------------------------------------------------ subjects

export type ApiSubject = {
  id: string;
  code: string;
  name: string;
  name_bn: string;
  level: "pre-primary" | "primary" | "secondary" | "higher-secondary";
  group:
    | "common"
    | "science"
    | "business"
    | "humanities"
    | "general"
    | "mujabbid";
  type: "compulsory" | "group" | "fourth" | "optional";
  curriculum: "nctb" | "madrasah" | "english_medium";
  full_marks: number;
  pass_mark: number;
  practical_marks: number;
  used_by: number;
  updated_at: string;
  /** Create only: an existing subject with the same level, group and name. */
  similar_code?: string | null;
};

export type SubjectBody = Omit<
  ApiSubject,
  "id" | "used_by" | "updated_at" | "similar_code"
>;

export const listSubjects = () =>
  call<{
    items: ApiSubject[];
    counts: Record<string, number>;
    levels: Partial<Record<ApiSubject["level"], number>>;
  }>(apiClient.get("/platform/subjects"));

export const createSubject = (body: SubjectBody) =>
  call<ApiSubject>(apiClient.post("/platform/subjects", body));

export const updateSubject = (id: string, body: SubjectBody) =>
  call<ApiSubject>(apiClient.put(`/platform/subjects/${id}`, body));

export const deleteSubject = (id: string) =>
  call<void>(apiClient.delete(`/platform/subjects/${id}`));

export const subjectUsage = (id: string) =>
  call<
    { id: string; name: string; district: string | null; added_at: string }[]
  >(apiClient.get(`/platform/subjects/${id}/usage`));

// ------------------------------------------------------------------ form templates

export type ApiFormSummary = {
  id: string;
  name: string;
  level: FormLevel;
  /** Admission, or re-admission of current students (PRD 12 §4.5). */
  purpose?: "admission" | "readmission";
  status: "draft" | "published" | "archived";
  kind: "standard" | "custom";
  version: number;
  has_unpublished_changes: boolean;
  sections_count: number;
  fields_count: number;
  assigned_institute_ids: string[];
  assignments: {
    institute_id: string;
    institute: string;
    classes: string[];
    is_open: boolean;
  }[];
  applications_this_session: number;
  updated_at: string;
  archived_at: string | null;
};

export type ApiForm = ApiFormSummary & {
  sections: FormSectionDef[];
  settings: FormSettings;
  published_sections: FormSectionDef[] | null;
  published_at: string | null;
};

export const listForms = () =>
  call<{ items: ApiFormSummary[]; counts: Record<string, number> }>(
    apiClient.get("/platform/form-templates")
  );

export const getForm = (id: string) =>
  call<ApiForm>(apiClient.get(`/platform/form-templates/${id}`));

export const createForm = (body: {
  name: string;
  level: FormLevel;
  sections?: FormSectionDef[];
  settings?: FormSettings;
  copy_from_id?: string;
  purpose?: "admission" | "readmission";
}) => call<ApiForm>(apiClient.post("/platform/form-templates", body));

export const patchForm = (
  id: string,
  body: { name?: string; level?: FormLevel }
) => call<ApiForm>(apiClient.patch(`/platform/form-templates/${id}`, body));

export const saveFormDraft = (
  id: string,
  body: {
    sections: FormSectionDef[];
    settings?: FormSettings;
    base_updated_at?: string;
  }
) => call<ApiForm>(apiClient.put(`/platform/form-templates/${id}/draft`, body));

export const duplicateForm = (id: string) =>
  call<ApiForm>(apiClient.post(`/platform/form-templates/${id}/duplicate`));

export const publishForm = (id: string) =>
  call<ApiForm & { published: { version: number } }>(
    apiClient.post(`/platform/form-templates/${id}/publish`)
  );

export const setFormAssignments = (id: string, instituteIds: string[]) =>
  call<ApiForm & { result: { added: number; removed: number } }>(
    apiClient.put(`/platform/form-templates/${id}/assignments`, {
      institute_ids: instituteIds,
    })
  );

export const archiveForm = (id: string, moveToId?: string) =>
  call<
    ApiForm & {
      result: {
        moved: number;
        merged: number;
        removed: number;
        needs_review: string[];
      };
    }
  >(
    apiClient.post(`/platform/form-templates/${id}/archive`, {
      move_to_id: moveToId ?? null,
    })
  );

// ------------------------------------------------------- a school's admission

const school = (id: string) => `/platform/institutes/${id}`;

export const listSchoolYears = (id: string) =>
  call<Page<ApiAcademicYear>>(apiClient.get(`${school(id)}/academic-years`));
export const createSchoolYear = (
  id: string,
  body: Pick<ApiAcademicYear, "name" | "starts_on" | "ends_on">
) =>
  call<ApiAcademicYear>(apiClient.post(`${school(id)}/academic-years`, body));
export const makeSchoolYearCurrent = (id: string, yearId: string) =>
  call<ApiAcademicYear>(
    apiClient.post(`${school(id)}/academic-years/${yearId}/make-current`)
  );
export const listSchoolLevels = (id: string) =>
  call<Page<ApiClassLevel>>(apiClient.get(`${school(id)}/class-levels`));
export const listSchoolSections = (id: string) =>
  call<Page<ApiSection>>(apiClient.get(`${school(id)}/class-sections`));
export const createSchoolSection = (
  id: string,
  body: Pick<ApiSection, "academic_year_id" | "class_level_id" | "name">
) => call<ApiSection>(apiClient.post(`${school(id)}/class-sections`, body));
export const listSchoolAdmissionForms = (id: string) =>
  call<{ items: AdmissionCatalogItem[] }>(
    apiClient.get(`${school(id)}/admission-forms`)
  );
export const setSchoolFormAvailability = (
  id: string,
  source: FormSource,
  formId: string,
  body: FormAvailabilityInput
) =>
  call<unknown>(
    apiClient.put(
      `${school(id)}/admission-forms/${source}/${formId}/availability`,
      body
    )
  );
