import MyClassesPage from "@/pages/Teacher/MyClassesPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/my-classes/")({
  beforeLoad: ({ context }) => {
    requirePermission(context.me, "classes_subjects:read");
    // Teachers, and admins who also teach (owner decision 2026-12-12).
    if (context.me?.role !== "teacher" && !context.me?.teaches) throw notFound();
  },
  component: MyClassesPage,
});
