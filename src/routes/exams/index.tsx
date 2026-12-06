import ExamsPage from "@/pages/Academic/ExamsPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/exams/")({
  // Bell notifications link here: `?exam_id=` opens the exam, `&tab=requests`
  // scrolls to its mark change requests.
  validateSearch: z.object({
    exam_id: z.string().optional(),
    tab: z.enum(["requests"]).optional(),
  }),
  beforeLoad: ({ context }) => requirePermission(context.me, "exams:read"),
  component: ExamsPage,
});
