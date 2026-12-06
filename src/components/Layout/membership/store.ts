import { AuthContext } from "@/context/AuthProvider";
import { initialsOf, shortNameOf, toneFor } from "@/lib/identity";
import type { Me, MeMembership } from "@/types/auth";
import { useContext, useMemo } from "react";
import type { MemberAccount, MemberRole, Membership } from "./type";

// Memberships come from `me.memberships`; the active one is on the session
// (`me.active_membership_id`). Switching is `POST /auth/switch` (useAuth.switchTo).

const isMemberRole = (role: string): role is MemberRole =>
  role === "teacher" || role === "guardian";

function toMembership(m: MeMembership): Membership | null {
  if (!isMemberRole(m.role) || !m.institute) return null;
  return {
    id: m.id,
    role: m.role,
    institute: {
      id: m.institute.id,
      name: m.institute.name,
      shortName: shortNameOf(m.institute.name),
      initials: initialsOf(m.institute.name),
      tone: toneFor(m.institute.id),
    },
    scope: m.scope ?? "",
    unread: m.unread,
    unusableReason: m.usable ? undefined : (m.reason_text ?? "Unavailable"),
  };
}

export const membershipsOf = (me: Me | null): Membership[] =>
  (me?.memberships ?? []).flatMap((m) => toMembership(m) ?? []);

export function useMemberships(): Membership[] {
  const { me } = useContext(AuthContext);
  return useMemo(() => membershipsOf(me), [me]);
}

export function useActiveMembership(): Membership | undefined {
  const { me } = useContext(AuthContext);
  const list = useMemberships();
  return list.find((m) => m.id === me?.active_membership_id) ?? list[0];
}

export function useMemberAccount(): MemberAccount {
  const { me } = useContext(AuthContext);
  const name = me?.user.name ?? "";
  return {
    name,
    email: me?.user.email ?? "",
    initials: initialsOf(name),
    photoUrl: me?.user.photo_url ?? undefined,
  };
}
