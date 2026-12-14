import {
  listAdmissionForms,
  type FormSource,
} from "@/api/services/admissionsService";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";

/**
 * The academic year a form admits into (set in "Set classes"), used to
 * preselect it when enrolling.
 */
export function useFormYear(source?: FormSource, formId?: string) {
  const { can } = useAuth();
  const forms = useQuery({
    queryKey: ["admissions", "forms"],
    queryFn: listAdmissionForms,
    enabled: !!formId && can("admissions:read"),
  });
  const form = forms.data?.items.find(
    (item) => item.source === source && item.id === formId
  );
  return form?.academic_year_id ?? undefined;
}
