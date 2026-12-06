import ConfirmEmailPage from "@/pages/Auth/ConfirmEmailPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/confirm-email")({
  validateSearch: z.object({
    token: z.string().optional(),
  }),
  component: ConfirmEmailPage,
});
