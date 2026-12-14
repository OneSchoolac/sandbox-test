// React Query hooks for the Owner console (`/platform/*`).
//
// Queries never toast (background refetches would spam); screens show an inline
// error with Retry. Mutations toast success and failure through
// `usePlatformMutation` (docs/adr/0006 §Toasts).
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { toast } from "react-toastify";
import { errorMessage } from "../errors";
import * as api from "../services/platformService";

export const platformKeys = {
  all: ["platform"] as const,
  plans: ["platform", "plans"] as const,
  institutes: ["platform", "institutes"] as const,
  instituteList: (params: api.InstituteListParams) =>
    ["platform", "institutes", "list", params] as const,
  instituteKpis: ["platform", "institutes", "kpis"] as const,
  activity: ["platform", "institutes", "activity"] as const,
  featureUsage: ["platform", "institutes", "feature-usage"] as const,
  institute: (id: string) => ["platform", "institutes", "detail", id] as const,
  overview: (id: string) => ["platform", "institutes", "detail", id, "overview"] as const,
  documents: (id: string) => ["platform", "institutes", "detail", id, "documents"] as const,
  departments: (id: string) =>
    ["platform", "institutes", "detail", id, "departments"] as const,
  billing: (id: string) => ["platform", "institutes", "detail", id, "billing"] as const,
  schoolYears: (id: string) =>
    ["platform", "institutes", "detail", id, "years"] as const,
  schoolLevels: (id: string) =>
    ["platform", "institutes", "detail", id, "levels"] as const,
  schoolSections: (id: string) =>
    ["platform", "institutes", "detail", id, "sections"] as const,
  schoolForms: (id: string) =>
    ["platform", "institutes", "detail", id, "admission-forms"] as const,
  payments: ["platform", "payments"] as const,
  paymentList: (params: api.PaymentListParams) =>
    ["platform", "payments", "list", params] as const,
  payment: (id: string) => ["platform", "payments", "detail", id] as const,
  subjects: ["platform", "subjects"] as const,
  forms: ["platform", "forms"] as const,
  form: (id: string) => ["platform", "forms", "detail", id] as const,
};

/** KPIs and lists are cached briefly (docs/db-design/05 §Reporting). */
const STALE = 30_000;

// ------------------------------------------------------------------ mutations

type MutationOptions<TVars, TData> = {
  mutationFn: (vars: TVars) => Promise<TData>;
  /** Toast on success; return null to stay quiet. */
  success?: (data: TData, vars: TVars) => string | null;
  /** Query keys to refetch after success (prefix match). */
  invalidate?: QueryKey[] | ((data: TData, vars: TVars) => QueryKey[]);
  /**
   * Called on failure before the default toast. Return true when the error is
   * handled (e.g. shown on form fields) and no toast should appear.
   */
  onError?: (err: unknown, vars: TVars) => boolean | void;
  onSuccess?: (data: TData, vars: TVars) => void;
};

export function usePlatformMutation<TVars = void, TData = unknown>(
  options: MutationOptions<TVars, TData>
) {
  const queryClient = useQueryClient();
  return useMutation<TData, unknown, TVars>({
    mutationFn: options.mutationFn,
    onSuccess: async (data, vars) => {
      const keys =
        typeof options.invalidate === "function"
          ? options.invalidate(data, vars)
          : (options.invalidate ?? [platformKeys.all]);
      await Promise.all(
        keys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      );
      const message = options.success?.(data, vars);
      if (message) toast.success(message);
      options.onSuccess?.(data, vars);
    },
    onError: (err, vars) => {
      if (options.onError?.(err, vars)) return;
      toast.error(errorMessage(err));
    },
  });
}

// ------------------------------------------------------------------ queries

export const usePlans = () =>
  useQuery({
    queryKey: platformKeys.plans,
    queryFn: api.listPlans,
    staleTime: 10 * 60_000,
  });

export const useInstituteList = (params: api.InstituteListParams) =>
  useQuery({
    queryKey: platformKeys.instituteList(params),
    queryFn: () => api.listInstitutes(params),
    placeholderData: keepPreviousData,
    staleTime: STALE,
  });

/** Every visible institute (pickers: record payment, assign form, …). */
export const useAllInstitutes = () =>
  useInstituteList({ page_size: 200 });

export const useInstituteKpis = () =>
  useQuery({
    queryKey: platformKeys.instituteKpis,
    queryFn: api.getInstituteKpis,
    staleTime: STALE,
  });

export const useActivity = () =>
  useQuery({
    queryKey: platformKeys.activity,
    queryFn: () => api.getActivity(6),
    staleTime: STALE,
    refetchInterval: 60_000,
  });

export const useFeatureUsage = () =>
  useQuery({
    queryKey: platformKeys.featureUsage,
    queryFn: api.getFeatureUsage,
    staleTime: STALE,
  });

export const useInstituteDetail = (id: string) =>
  useQuery({
    queryKey: platformKeys.institute(id),
    queryFn: () => api.getInstitute(id),
    enabled: !!id,
  });

export const useInstituteOverview = (id: string) =>
  useQuery({
    queryKey: platformKeys.overview(id),
    queryFn: () => api.getInstituteOverview(id),
    staleTime: STALE,
  });

export const useInstituteDepartments = (id: string) =>
  useQuery({
    queryKey: platformKeys.departments(id),
    queryFn: () => api.getInstituteDepartments(id),
    staleTime: STALE,
  });

export const useSchoolYears = (id: string) =>
  useQuery({
    queryKey: platformKeys.schoolYears(id),
    queryFn: () => api.listSchoolYears(id),
  });

export const useSchoolLevels = (id: string) =>
  useQuery({
    queryKey: platformKeys.schoolLevels(id),
    queryFn: () => api.listSchoolLevels(id),
  });

export const useSchoolSections = (id: string) =>
  useQuery({
    queryKey: platformKeys.schoolSections(id),
    queryFn: () => api.listSchoolSections(id),
  });

export const useSchoolAdmissionForms = (id: string) =>
  useQuery({
    queryKey: platformKeys.schoolForms(id),
    queryFn: () => api.listSchoolAdmissionForms(id),
  });

export const useInstituteLogins = (id: string, days: number) =>
  useQuery({
    queryKey: [...platformKeys.institute(id), "logins", days],
    queryFn: () =>
      api.listInstituteLogins(id, {
        from: new Date(Date.now() - days * 86_400_000).toISOString(),
        page_size: 100,
      }),
    staleTime: STALE,
  });

export const useInstituteSubjects = (id: string) =>
  useQuery({
    queryKey: [...platformKeys.institute(id), "subjects"],
    queryFn: () => api.listInstituteSubjects(id),
  });

export const useInstituteDocuments = (id: string) =>
  useQuery({
    queryKey: platformKeys.documents(id),
    queryFn: () => api.listDocuments(id),
  });

export const useInstituteBilling = (id: string) =>
  useQuery({
    queryKey: platformKeys.billing(id),
    queryFn: () => api.getInstituteBilling(id),
  });

export const usePaymentsSummary = () =>
  useQuery({
    queryKey: [...platformKeys.payments, "summary"],
    queryFn: api.getPaymentsSummary,
    staleTime: STALE,
  });

export const useDue = () =>
  useQuery({
    queryKey: [...platformKeys.payments, "due"],
    queryFn: api.getDue,
    staleTime: STALE,
  });

export const usePaymentList = (params: api.PaymentListParams) =>
  useQuery({
    queryKey: platformKeys.paymentList(params),
    queryFn: () => api.listPayments(params),
    placeholderData: keepPreviousData,
  });

export const usePayment = (id: string | undefined) =>
  useQuery({
    queryKey: platformKeys.payment(id ?? ""),
    queryFn: () => api.getPayment(id!),
    enabled: !!id,
  });

export const useSubjectsQuery = () =>
  useQuery({ queryKey: platformKeys.subjects, queryFn: api.listSubjects });

export const useSubjectUsage = (id: string) =>
  useQuery({
    queryKey: [...platformKeys.subjects, "usage", id],
    queryFn: () => api.subjectUsage(id),
  });

export const useFormsQuery = () =>
  useQuery({ queryKey: platformKeys.forms, queryFn: api.listForms });

export const useFormQuery = (id: string | undefined) =>
  useQuery({
    queryKey: platformKeys.form(id ?? ""),
    queryFn: () => api.getForm(id!),
    enabled: !!id,
  });
