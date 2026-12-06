import type { Tone } from "@/lib/tones";

/** Roles one person may hold at several institutes (docs/auth/02 §Memberships). */
export type MemberRole = "teacher" | "guardian";

export type MembershipInstitute = {
  id: string;
  name: string;
  /** Fits the top bar, e.g. "Padma Ideal". */
  shortName: string;
  initials: string;
  tone: Tone;
};

/** One (institute, role) pair the signed-in account belongs to. */
export type Membership = {
  id: string;
  role: MemberRole;
  institute: MembershipInstitute;
  /** What the role covers there: classes taught, or the children. */
  scope: string;
  /** New items waiting in that institute, shown on the switcher. */
  unread: number;
  /** Set when the membership can't be opened ("Turned off by the school"). */
  unusableReason?: string;
};

export type MemberAccount = {
  name: string;
  email: string;
  initials: string;
  photoUrl?: string;
};
