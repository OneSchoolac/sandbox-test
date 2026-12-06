import { requirePermission } from "@/utils/guards";
import StudentsPage from "@/pages/Academic/StudentsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/students/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "students:read"),
  component: StudentsPage,
});
