import type { Tone } from "@/lib/tones";

// Sign-in accounts of one institute (PRD identity/06). Shared by the Owner's
// Institute › Users tab (/platform/institutes/{id}/users) and, later, Admin › Users.

export type AccountRole =
  | "admin"
  | "staff"
  | "teacher"
  | "student"
  | "guardian";

export type AccountStatus = "active" | "invited" | "disabled";

export type UserAccount = {
  id: string;
  name: string;
  initials: string;
  role: AccountRole;
  email: string;
  /** Duty, title, class/roll or children; null shows "—". */
  linkedTo: string | null;
  status: AccountStatus;
  /** "Today, 10:05", "19 Nov"; null = never signed in. */
  lastSignIn: string | null;
  /** Masked contacts the reset link goes to. */
  contactsMasked: string;
  /** The person also belongs to other schools (the UI never learns which). */
  shared?: boolean;
};

export type SignInRecord = {
  id: string;
  /** ISO date of the sign-in. */
  at: string;
  /** "08:14 → 09:40 · 1 h 26 m", or null while signed in. */
  span: string | null;
  device: string;
  location?: string;
  /** Shown when the session didn't end with a normal sign-out. */
  endReason?: string;
  /** R2.2: opened by OneSchool support with this reason. */
  supportReason?: string;
};

export const roleMeta: Record<AccountRole, { label: string; tone: Tone }> = {
  admin: { label: "Admin", tone: "brand" },
  staff: { label: "Staff", tone: "warning" },
  teacher: { label: "Teacher", tone: "teal" },
  student: { label: "Student", tone: "purple" },
  guardian: { label: "Guardian", tone: "pink" },
};

export const statusMeta: Record<AccountStatus, { label: string; tone: Tone }> =
  {
    active: { label: "Active", tone: "success" },
    invited: { label: "Invite sent", tone: "warning" },
    disabled: { label: "Disabled", tone: "danger" },
  };
