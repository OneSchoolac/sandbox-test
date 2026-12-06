import { useSyncExternalStore } from "react";

// Mock of the impersonation session (docs/auth/08, release 2.2). The real API
// swaps the session cookie; here the shell just renders the target's console.
// A reload ends it, which the real session would survive.

export const IMPERSONATION_MINUTES = 30;

export type ImpersonationTarget = {
  name: string;
  initials: string;
  role: "admin" | "staff" | "teacher" | "guardian";
  roleLabel: string;
  instituteName: string;
};

export type Impersonation = {
  target: ImpersonationTarget;
  reason: string;
  /** Epoch ms; 30 min after start, no renewal. */
  expiresAt: number;
  /** Where Stop returns the Owner. */
  returnTo: string;
};

let current: Impersonation | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function startImpersonation(session: Omit<Impersonation, "expiresAt">) {
  current = {
    ...session,
    expiresAt: Date.now() + IMPERSONATION_MINUTES * 60_000,
  };
  emit();
}

/** POST /auth/impersonation/stop; returns where the Owner should go. */
export function stopImpersonation() {
  const returnTo = current?.returnTo;
  current = null;
  emit();
  return returnTo;
}

export const useImpersonation = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current
  );
