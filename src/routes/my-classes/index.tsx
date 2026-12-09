import MyClassesPage from "@/pages/Teacher/MyClassesPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/my-classes/")({
  beforeLoad: ({ context }) => {
    requirePermission(context.me, "classes_subjects:read");
    if (context.me?.role !== "teacher") throw notFound();
  },
  component: MyClassesPage,
});
