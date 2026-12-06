import type { Me, Permission } from "@/types/auth";
import { notFound } from "@tanstack/react-router";

/**
 * Route guard (docs/auth/06 §Route guards): a missing permission renders the
 * not-found page instead of redirecting, so the problem stays visible. The API
 * enforces the same rule regardless.
 */
export function requirePermission(
  me: Me | null | undefined,
  permission: Permission
) {
  if (!me?.permissions.includes(permission)) throw notFound();
}
