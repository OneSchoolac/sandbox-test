import { requirePermission } from "@/utils/guards";
import TeachersPage from "@/pages/Academic/TeachersPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/teachers/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "teachers:read"),
  component: TeachersPage,
});
