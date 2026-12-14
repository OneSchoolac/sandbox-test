import { requirePermission } from "@/utils/guards";
import YearEndPage, { type YearEndSearch } from "@/pages/Academic/YearEndPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/students/year-end")({
  beforeLoad: ({ context }) => requirePermission(context.me, "students:manage"),
  validateSearch: (search: Record<string, unknown>): YearEndSearch => ({
    ...(typeof search.year === "string" && { year: search.year }),
    ...(typeof search.section === "string" && { section: search.section }),
  }),
  component: YearEndPage,
});
