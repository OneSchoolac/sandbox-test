import ResultsPage from "@/pages/Results";
import { notFound, redirect, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Results for every role (PRD 08, 2026-12-13): admins get the results hub,
 * class teachers their sections, guardians and students their results.
 * Marks entry moved to /marks-entry; old paper links (bell notifications
 * carry `?exam_id=&section_id=&subject_id=`) forward there.
 */
export const Route = createFileRoute("/results/")({
  validateSearch: z.object({
    exam_id: z.string().optional(),
    class_id: z.string().optional(),
    tab: z.enum(["sheet", "analysis", "checks"]).optional(),
    section_id: z.string().optional(),
    subject_id: z.string().optional(),
  }),
  beforeLoad: ({ context, search }) => {
    const permissions = context.me?.permissions ?? [];
    if (search.subject_id && permissions.includes("marks:enter")) {
      throw redirect({
        to: "/marks-entry",
        search: {
          exam_id: search.exam_id,
          section_id: search.section_id,
          subject_id: search.subject_id,
        },
        replace: true,
      });
    }
    if (
      !permissions.includes("results:read") &&
      !permissions.includes("results:publish")
    )
      throw notFound();
  },
  component: ResultsPage,
});
