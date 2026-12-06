import ExamsPage from "@/pages/Academic/ExamsPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/exams/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "exams:read"),
  component: ExamsPage,
});
