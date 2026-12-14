import ResultsPage from "@/pages/Teacher/ResultsPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/marks-entry/")({
  // Bell notifications link to one paper: `?exam_id=&section_id=&subject_id=`.
  validateSearch: z.object({
    exam_id: z.string().optional(),
    section_id: z.string().optional(),
    subject_id: z.string().optional(),
  }),
  beforeLoad: ({ context }) => requirePermission(context.me, "marks:enter"),
  component: ResultsPage,
});
