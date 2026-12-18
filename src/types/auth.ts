import type { Locale } from "@/i18n/storage";
import type { DateSettings } from "@/lib/dates";
// Mirrors the backend `Role` and `Permission` enums
// (oneschool-dashboard-backend/src/application/auth/permissions.py).
// Check in review that the two lists match until the repos share a generated file.

export type Role =
  | "owner"
  | "admin"
  | "staff"
  | "teacher"
  | "student"
  | "guardian";

export type Permission =
  // Platform (Owner)
  | "institutes:read"
  | "institutes:manage"
  | "form_templates:manage"
  | "subjects_directory:manage"
  | "holiday_templates:manage"
  | "payments:manage"
  | "result_presets:manage"
  | "support:impersonate"
  // Institute
  | "institute_settings:manage"
  | "billing:read"
  | "billing:pay"
  | "users:read"
  | "users:manage"
  | "reports:read"
  | "students:read"
  | "students:manage"
  | "student_notes:read"
  | "student_notes:write"
  | "teachers:read"
  | "teachers:manage"
  | "classes_subjects:read"
  | "classes_subjects:manage"
  | "routine:read"
  | "calendar:read"
  | "attendance:record"
  | "attendance:read"
  | "attendance:configure"
  | "attendance:fines"
  | "exams:read"
  | "exams:manage"
  | "marks:class_test" | "marks:enter"
  | "marks:read"
  | "marks:manual"
  | "results:read"
  | "results:publish"
  | "results:policy"
  | "admission_forms:manage"
  | "admissions:read"
  | "admissions:update"
  | "notices:read"
  | "notices:publish"
  | "messages:send";

export type MembershipReason =
  | "membership_disabled"
  | "institute_suspended"
  | "role_disabled";

export type MeMembership = {
  id: string;
  role: Role;
  status: "invited" | "active" | "disabled";
  institute: { id: string; name: string; logo_url: string | null } | null;
  scope: string | null;
  usable: boolean;
  reason?: MembershipReason;
  reason_text?: string;
  unread: number;
};

export type Seats = Partial<
  Record<Exclude<Role, "owner">, { used: number; limit: number | null }>
>;

export type Features = {
  admission: boolean;
  results: boolean;
  users: boolean;
  notices: boolean;
  studentDashboard: boolean;
  guardianDashboard: boolean;
  /** Off unless the Owner switches it on (attendance #51). */
  attendance: boolean;
  /** Result policy (spec result-policy #69): off unless the Owner switches it on. */
  resultPolicy: boolean;
};

/** `GET /auth/me` (docs/auth/05 §me payload). */
export type Me = {
  user: {
    id: string;
    name: string;
    email: string;
    phone_masked: string | null;
    photo_url: string | null;
    sign_in_code: boolean;
  };
  role: Role;
  /** The language the person chose; null = never chose (i18n spec). */
  locale: Locale | null;
  /** What applies now: user choice → school default → role fallback. */
  effective_locale: Locale;
  /** Effective institute settings for the active membership (#36). */
  settings?: {
    locale: Locale;
    document_locale: "en" | "bn" | "both";
    /** Resolved from the school's mode and the user's choice (#37). */
    playful_effects: {
      enabled: boolean;
      can_toggle: boolean;
      preference: boolean | null;
    };
    guardian_milestones: boolean;
    refresh_seconds: number;
  };
  institute: {
    id: string;
    slug: string;
    name: string;
    status: "trial" | "active" | "suspended";
    plan: string;
    trial_ends_at: string | null;
  } | null;
  memberships: MeMembership[];
  active_membership_id: string;
  permissions: Permission[];
  /** Admin whose login is linked to a teacher profile: the Admin console adds "My teaching". */
  teaches?: boolean;
  features: Features | null;
  seats?: Seats;
  /** How the active institute shows dates (D12); absent for the Owner. */
  date_settings?: DateSettings;
};
