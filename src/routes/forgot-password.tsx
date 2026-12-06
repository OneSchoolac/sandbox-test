import ForgotPasswordPage from "@/pages/Auth/ForgotPasswordPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/forgot-password")({
  validateSearch: z.object({ email: z.string().optional() }),
  component: ForgotPasswordPage,
});
