import type { Tone } from "@/lib/tones";

export type InstituteStatus = "active" | "trial" | "suspended";
export type InstitutePlan = "free" | "basic" | "standard" | "premium" | "trial";
export type RenewalState = "upcoming" | "trial" | "overdue" | "expired";

export type Institute = {
  id: string;
  name: string;
  initials: string;
  avatarTone: Tone;
  eiin: string;
  district: string;
  division: string;
  status: InstituteStatus;
  plan: InstitutePlan;
  /** null until the Admin student module exists (docs/adr/0001). */
  students: number;
  teachers: number;
  staff: number;
  onlineNow: number;
  /** "21 Jan 2027", or "—" when there is no billing period. */
  renewalDate: string;
  /** ISO date behind renewalDate, for sorting. */
  renewalIso?: string | null;
  renewalNote: string;
  renewalState: RenewalState;
  /** Outstanding amount in BDT; null when nothing is billed yet (trial). */
  due: number | null;
  subscriptionOn: boolean;
};

export type InstituteType =
  | "school"
  | "college"
  | "school-college"
  | "madrasah"
  | "english-medium";

export type InstituteFeature =
  | "admission"
  | "results"
  | "users"
  | "notices"
  | "studentDashboard"
  | "guardianDashboard"
  | "attendance"
  | "resultPolicy";

/** Contact and setup details shown on the detail page and edited in "Edit info". */
export type InstituteProfile = {
  type: InstituteType;
  address: string;
  principal: string;
  /** Mobile without +880, e.g. "1711-204518". */
  phone: string;
  /** Principal's mobile, same format. */
  principalPhone?: string;
  /** Institute's email (Add institute · details). */
  email?: string;
  /** Owner-only internal note. */
  note?: string;
  adminName: string;
  adminEmail: string;
  /** e.g. "Jan 2024" */
  joined: string;
  /** Signed URL of the uploaded logo (expires after a few minutes). */
  logoUrl?: string;
  logoFileId?: string;
  suspendedReason?: string | null;
  suspendedNote?: string | null;
  features: Record<InstituteFeature, boolean>;
};

export type ActivityItem = {
  id: string;
  initials: string;
  name: string;
  role: string;
  action: string;
  institute: string;
  device: string;
  time: string;
};

export type FeatureUsage = {
  feature: string;
  percent: number;
  institutes: number;
};
