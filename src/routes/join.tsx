import JoinPage from "@/pages/Auth/JoinPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/join")({
  validateSearch: z.object({
    token: z.string().optional(),
  }),
  component: JoinPage,
});
