import type { Tone } from "@/lib/tones";
import type { Permission } from "@/types/auth";
import type { MembershipInstitute } from "../membership/type";

export type ConsoleRole =
  | "admin"
  | "owner"
  | "teacher"
  | "guardian"
  | "student";

export type NavBadge = { label: string; tone: Tone };

export type ConsoleNavItem = {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Route path. Items without one are rendered but not navigable yet. */
  to?: string;
  badge?: NavBadge;
  /** Live badge from a React hook (e.g. an API count); wins over `badge`. */
  useBadge?: () => NavBadge | undefined;
  /** Hidden unless `me.permissions` has it (docs/auth/06). Staff see the Admin
   * console minus what they can't open. */
  requires?: Permission;
  /** Shown only to an admin who also teaches (`me.teaches`). */
  teachingOnly?: boolean;
};

export type ConsoleNavGroup = {
  label: string;
  items: ConsoleNavItem[];
};

export type ConsoleSearchResult = {
  id: string;
  title: string;
  subtitle: string;
  /** Badge on the right, e.g. "Institute", "User". */
  kind: string;
  initials: string;
  tone: Tone;
  href: string;
};

export type ConsoleNotification = {
  id: string;
  text: string;
  time: string;
  tone: Tone;
  href?: string;
};

export type ConsoleConfig = {
  role: ConsoleRole;
  /** Line under the OneSchool wordmark, e.g. "Owner console" or the institute name. */
  subtitle: string;
  navGroups: ConsoleNavGroup[];
  searchPlaceholder: string;
  /** Topbar search source; without it the search box is inert. */
  search?: (query: string) => ConsoleSearchResult[];
  /** Bell panel items; without them the bell is inert. */
  notifications?: ConsoleNotification[];
  /** Optional card pinned above the signed-in user (system status, plan, …). */
  footerCard?: { title: string; description: string; tone: Tone };
  /**
   * The account can belong to several institutes (teachers, guardians): the top
   * bar shows the institute switcher and the avatar carries the institute crest.
   */
  multiInstitute?: boolean;
  /** Institute the user is acting in; set from the active membership. */
  institute?: MembershipInstitute;
  /** The user's own Account page, offered in the sidebar user menu. */
  accountPath?: string;
  /** The user's own role profile (teacher: /my-profile), offered next to Account. */
  profilePath?: string;
  /** Filled from `me.user` by `useConsole()`. */
  user: { name: string; email?: string; initials: string; photoUrl?: string };
};
