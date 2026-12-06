import { useMemo } from "react";
import {
  platformKeys,
  useAllInstitutes,
  useInstituteDetail,
  usePlatformMutation,
} from "@/api/hooks/usePlatform";
import * as api from "@/api/services/platformService";
import type { Tone } from "@/lib/tones";
import { format, parseISO } from "date-fns";
import type { Institute, InstituteProfile } from "../InstitutesPage/type";
import { allFeaturesOn } from "./profiles";

// Owner institutes API behind the function names the mock store had
// (docs/adr/0001). API rows are mapped onto the UI's `Institute` /
// `InstituteProfile` types so components stay unchanged.

const avatarTones: Tone[] = ["brand", "success", "purple", "teal", "pink", "warning"];

/** Stable tone per institute id. */
const toneOf = (id: string): Tone => {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return avatarTones[Math.abs(hash) % avatarTones.length];
};

export const formatDate = (iso: string | null | undefined, pattern = "d MMM yyyy") =>
  iso ? format(parseISO(iso), pattern) : "—";

export function toInstitute(row: api.ApiInstituteRow): Institute {
  return {
    id: row.id,
    name: row.name,
    initials: initialsOf(row.name),
    avatarTone: toneOf(row.id),
    eiin: row.eiin ?? "",
    district: row.district ?? "",
    division: row.division ?? "",
    status: row.status,
    plan: row.plan,
    students: row.students,
    teachers: row.teachers,
    staff: row.staff,
    onlineNow: row.online_now,
    renewalDate: formatDate(row.renewal_date),
    renewalIso: row.renewal_date,
    renewalNote: row.renewal_note,
    renewalState: row.renewal_state,
    due: row.due,
    subscriptionOn: row.subscription_on,
  };
}

export function toProfile(detail: api.ApiInstitute): InstituteProfile {
  return {
    type: detail.type,
    address: detail.address ?? "",
    principal: detail.principal ?? "",
    phone: detail.phone ?? "",
    principalPhone: detail.principal_phone ?? undefined,
    email: detail.email ?? undefined,
    note: detail.note ?? undefined,
    adminName: detail.admin_name ?? "",
    adminEmail: detail.admin_email ?? "",
    joined: formatDate(detail.joined, "MMM yyyy"),
    logoUrl: detail.logo?.url,
    logoFileId: detail.logo?.id,
    features: { ...allFeaturesOn, ...detail.features },
    suspendedReason: detail.suspended_reason,
    suspendedNote: detail.suspended_note,
  };
}

/** Every visible institute, mapped for the UI. `query` carries loading/error. */
export function useInstitutesQuery() {
  const query = useAllInstitutes();
  const institutes = useMemo(
    () => (query.data?.items ?? []).map(toInstitute),
    [query.data]
  );
  return { query, institutes };
}

export const useInstitutes = () => useInstitutesQuery().institutes;

/** One institute with its profile; `record` is undefined while loading. */
export function useInstitute(id: string) {
  const query = useInstituteDetail(id);
  const record = useMemo(
    () =>
      query.data
        ? {
            institute: toInstitute(query.data),
            profile: toProfile(query.data),
            detail: query.data,
          }
        : undefined,
    [query.data]
  );
  return { query, record };
}

// ------------------------------------------------------------------ mutations

/** Everything institute-shaped that a change can affect. */
const instituteKeys = (id?: string) => [
  platformKeys.institutes,
  platformKeys.payments,
  ...(id ? [platformKeys.institute(id)] : []),
];

export const useCreateInstitute = () =>
  usePlatformMutation({
    mutationFn: api.createInstitute,
    invalidate: () => instituteKeys(),
    success: (created) =>
      `${created.name} created${
        created.admin.sent_to?.length
          ? ` · invite sent to ${created.admin.sent_to.join(" and ")}`
          : ""
      }`,
  });

export const useUpdateInstitute = (id: string) =>
  usePlatformMutation({
    mutationFn: (body: api.InstitutePatchBody) => api.patchInstitute(id, body),
    invalidate: () => instituteKeys(id),
    success: (institute) => `Saved changes to ${institute.name}`,
  });

export const useSetFeature = (id: string, name: string) =>
  usePlatformMutation({
    mutationFn: (vars: { feature: api.FeatureKey; on: boolean; label: string }) =>
      api.putFeatures(id, { [vars.feature]: vars.on }),
    invalidate: () => [platformKeys.institute(id), platformKeys.featureUsage],
    success: (_, vars) =>
      `${vars.label} turned ${vars.on ? "on" : "off"} for ${name}`,
  });

export const useSuspendInstitute = (id: string) =>
  usePlatformMutation({
    mutationFn: (body: { reason: api.SuspendReason; note?: string }) =>
      api.suspendInstitute(id, body),
    invalidate: () => instituteKeys(id),
    success: (institute) =>
      `Subscription turned off for ${institute.name}${
        institute.sessions_ended
          ? ` · ${institute.sessions_ended} signed-in session${institute.sessions_ended === 1 ? "" : "s"} ended`
          : ""
      }`,
  });

export const useResumeInstitute = () =>
  usePlatformMutation({
    mutationFn: (id: string) => api.resumeInstitute(id),
    invalidate: (_, id) => instituteKeys(id),
    success: (institute) => `Subscription turned on for ${institute.name}`,
  });

export const useChangePlan = (id: string) =>
  usePlatformMutation({
    mutationFn: (vars: { plan: api.PaidPlan; when: "now" | "renewal" }) =>
      api.changePlan(id, vars.plan, vars.when),
    invalidate: () => [...instituteKeys(id), platformKeys.billing(id)],
    success: (result) => {
      const name = result.institute.name;
      const plan = result.institute.plan_label;
      if (result.when === "renewal") {
        return `${name} moves to the new plan on ${formatDate(result.effective_on)}`;
      }
      if (result.invoice) {
        return `${name} is now on ${plan} · invoice ${result.invoice.number} for ৳${result.invoice.amount.toLocaleString("en-IN")} added`;
      }
      if (result.credit) {
        return `${name} is now on ${plan} · ৳${result.credit.toLocaleString("en-IN")} added as credit`;
      }
      return `${name} is now on ${plan}`;
    },
  });

export const useSendNotice = () =>
  usePlatformMutation({
    mutationFn: api.sendNotice,
    invalidate: () => [platformKeys.payments, platformKeys.activity],
    success: (result) =>
      result.unreachable.length
        ? `Notice sent to ${result.institutes} institute${result.institutes === 1 ? "" : "s"}. No contact for ${result.unreachable.join(", ")}.`
        : `Notice sent to ${result.institutes} institute${result.institutes === 1 ? "" : "s"}`,
  });

/** "Padma Ideal School & College" → "PI" */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => /^[A-Za-z]/.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

export const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
