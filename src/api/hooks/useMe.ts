import type { Me, Permission, Role } from "@/types/auth";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { apiClient, meQueryKey } from "../clients/apiClient";

export { meQueryKey };

/** GET /auth/me. `null` when signed out (401) instead of throwing. */
export async function fetchMe(): Promise<Me | null> {
  try {
    const { data } = await apiClient.get<Me>("/auth/me");
    return data;
  } catch (err) {
    if (
      isAxiosError(err) &&
      (err.response?.status === 401 || err.response?.status === 403)
    ) {
      return null;
    }
    throw err;
  }
}

export const meQuery = queryOptions({
  queryKey: meQueryKey,
  queryFn: fetchMe,
  staleTime: 5 * 60_000,
  retry: false,
});

export const useMe = () => useQuery(meQuery);

export const can = (me: Me | null | undefined, permission: Permission) =>
  !!me?.permissions.includes(permission);

/** A role's start page: a route path, so guards can `redirect({ to })`. */
export type HomePath =
  | "/"
  | "/institutes"
  | "/applications/overview"
  | "/login";

/** Where a role lands after sign-in (docs/auth/06 §Consoles and navigation). */
export function homeFor(me: Pick<Me, "role"> | null | undefined): HomePath {
  const home: Record<Role, HomePath> = {
    // The Owner dashboard isn't built yet; Institutes is the Owner's start page.
    owner: "/institutes",
    admin: "/",
    staff: "/applications/overview",
    teacher: "/",
    student: "/",
    guardian: "/",
  };
  return me ? home[me.role] : "/login";
}
