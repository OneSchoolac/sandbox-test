import SignupPage from "@/pages/Auth/SignupPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/signup")({
  validateSearch: z.object({
    step: z.literal("verify").optional(),
    email: z.string().optional(),
  }),
  component: SignupPage,
});
