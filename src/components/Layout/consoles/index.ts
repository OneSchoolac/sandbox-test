import { AuthContext } from "@/context/AuthProvider";
import { initialsOf } from "@/lib/identity";
import type { Me, Role } from "@/types/auth";
import { useContext, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useImpersonation } from "../impersonation/store";
import { useActiveMembership } from "../membership/store";
import { adminConsole, adminPlanCard } from "./admin";
import { guardianConsole } from "./guardian";
import { ownerConsole } from "./owner";
import { studentConsole } from "./student";
import { teacherConsole } from "./teacher";
import type {
  ConsoleConfig,
  ConsoleNavGroup,
  ConsoleNavItem,
  ConsoleRole,
} from "./type";

const consoles: Record<ConsoleRole, ConsoleConfig> = {
  admin: adminConsole,
  owner: ownerConsole,
  teacher: teacherConsole,
  guardian: guardianConsole,
  student: studentConsole,
};

/** Staff use the Admin shell, filtered by permission (docs/auth/02 §Roles). */
const consoleRole = (role: Role): ConsoleRole =>
  role === "staff" ? "admin" : role;

export const isNavItemActive = (pathname: string, to: string) =>
  to === "/"
    ? pathname === "/"
    : to === "/results" && pathname.startsWith("/results/policy")
    ? false
    : pathname === to || pathname.startsWith(`${to}/`);

/** Items the user can open. */
const itemsFor = (items: ConsoleNavItem[], me: Me | null) => {
  const allowed = new Set(me?.permissions ?? []);
  return items.filter(
    (item) =>
      (!item.requires || allowed.has(item.requires)) &&
      (!item.teachingOnly || !!me?.teaches)
  );
};

/** Drop items the user can't open, then groups that end up empty. */
export function navFor(
  groups: ConsoleNavGroup[],
  me: Me | null
): ConsoleNavGroup[] {
  return groups
    .map((group) => ({ ...group, items: itemsFor(group.items, me) }))
    .filter((group) => group.items.length > 0);
}

/**
 * The shell for the signed-in user: the console of the **active membership**
 * in `me`, so switching institute can switch console (teacher at one school,
 * guardian at another).
 */
export function useConsole(): ConsoleConfig {
  const { me } = useContext(AuthContext);
  const membership = useActiveMembership();
  const impersonation = useImpersonation();
  const { t } = useTranslation();

  return useMemo<ConsoleConfig>(() => {
    // Owner "View as user" (docs/auth/08, R2.2): the target's console, one
    // membership, no institute switcher and no Account page.
    if (impersonation) {
      const { target } = impersonation;
      return {
        ...consoles[consoleRole(target.role)],
        subtitle: target.instituteName,
        user: { name: target.name, initials: target.initials },
        multiInstitute: false,
        institute: undefined,
        accountPath: undefined,
        profilePath: undefined,
      };
    }
    const base = consoles[consoleRole(me?.role ?? "admin")];
    const name = me?.user.name ?? "";
    return {
      ...base,
      navGroups: navFor(base.navGroups, me),
      tabBar: base.tabBar && {
        tabs: itemsFor(base.tabBar.tabs, me),
        more: itemsFor(base.tabBar.more, me),
      },
      subtitle: me?.institute?.name ?? base.subtitle,
      footerCard:
        base.role === "admin" && me?.institute
          ? adminPlanCard(me.institute, t)
          : base.footerCard,
      institute: base.multiInstitute ? membership?.institute : undefined,
      user: {
        name,
        email: me?.user.email,
        initials: initialsOf(name),
        photoUrl: me?.user.photo_url ?? undefined,
      },
    };
  }, [impersonation, me, membership, t]);
}
