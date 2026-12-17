import { requirePermission } from "@/utils/guards";
import StudentProfilePage from "@/pages/Academic/StudentProfilePage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/students/$studentId")({
  beforeLoad: ({ context }) => requirePermission(context.me, "students:read"),
  validateSearch: (search: Record<string, unknown>) => ({
    tab: search.tab === "Notes" ? "Notes" as const : search.tab === "Results" ? "Results" as const : search.tab === "Subjects" ? "Subjects" as const : search.tab === "Attendance" ? "Attendance" as const : undefined,
  }),
  component: StudentProfilePage,
});
