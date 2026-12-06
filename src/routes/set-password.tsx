import SetPasswordPage from "@/pages/Auth/SetPasswordPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/set-password")({
  validateSearch: z.object({
    token: z.string().optional(),
    purpose: z.enum(["invite", "reset"]).optional(),
  }),
  component: SetPasswordPage,
});
