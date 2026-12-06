import { createFileRoute, redirect } from "@tanstack/react-router";

// The old self-registration is gone (PRD identity/03): schools register at /signup.
export const Route = createFileRoute("/register")({
  beforeLoad: () => {
    throw redirect({ to: "/signup" });
  },
});
