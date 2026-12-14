import ClassDetailPage from "@/pages/Academic/ClassDetailPage";
import type { ClassDetailSearch } from "@/pages/Academic/ClassDetailPage/type";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/classes/$classId")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "classes_subjects:read"),
  validateSearch: (search: Record<string, unknown>): ClassDetailSearch => ({
    ...(typeof search.section === "string" && { section: search.section }),
    ...(typeof search.year === "string" && { year: search.year }),
  }),
  component: ClassDetailPage,
});
