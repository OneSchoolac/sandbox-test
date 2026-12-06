import LoginPage from "@/pages/Auth/LoginPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({
    redirect: z.string().optional(),
    reset: z.coerce.number().optional(),
    email: z.string().optional(),
  }),
  component: LoginPage,
});
