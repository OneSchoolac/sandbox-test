import { can as canDo, meQueryKey, useMe } from "@/api/hooks/useMe";
import {
  login,
  loginTwoFactor,
  logout as logoutRequest,
  switchMembership,
  type CodeRequired,
} from "@/api/services/identityService";
import { stopImpersonation } from "@/components/Layout/impersonation/store";
import type { Me, Permission } from "@/types/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { toast } from "react-toastify";

export type SignInResult = { status: "ok"; me: Me } | CodeRequired;

/** `?redirect` must be a same-origin path; anything else goes home. */
export const safeRedirect = (redirect: string | undefined, home: string) =>
  redirect && redirect.startsWith("/") && !redirect.startsWith("//")
    ? redirect
    : home;

/**
 * Auth state from `GET /auth/me` (docs/auth/06 §Auth state). The session lives
 * in an HttpOnly cookie; this hook never touches a token.
 */
export const useAuth = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me, isPending } = useMe();

  const status: "loading" | "authenticated" | "anonymous" = isPending
    ? "loading"
    : me
      ? "authenticated"
      : "anonymous";

  const setMe = useCallback(
    (next: Me) => queryClient.setQueryData(meQueryKey, next),
    [queryClient]
  );

  /** POST /auth/login. Owner, Admin and Teacher get `two_factor_required`. */
  const signIn = async (
    email: string,
    password: string,
    remember: boolean
  ): Promise<SignInResult> => {
    const result = await login({ email, password, remember });
    if (result.status === "ok") setMe(result.me);
    return result;
  };

  /** POST /auth/login/two-factor */
  const submitSignInCode = async (challengeId: string, code: string) => {
    const result = await loginTwoFactor({ challenge_id: challengeId, code });
    setMe(result.me);
    return result.me;
  };

  /** POST /auth/switch, then a clean cache so no data of the other school survives. */
  const switchTo = async (membershipId: string) => {
    const next = await switchMembership(membershipId);
    queryClient.clear();
    setMe(next);
    return next;
  };

  const logout = async () => {
    // Ending the Owner's session ends any impersonation it started.
    stopImpersonation();
    try {
      await logoutRequest();
    } catch {
      // Already signed out server-side; clear locally either way.
    }
    queryClient.clear();
    queryClient.setQueryData(meQueryKey, null);
    navigate({ to: "/login" });
    toast.success("Logged out successfully");
  };

  return {
    me: me ?? null,
    status,
    isAuthenticated: status === "authenticated",
    can: (permission: Permission) => canDo(me, permission),
    signIn,
    submitSignInCode,
    switchTo,
    setMe,
    logout,
  };
};
