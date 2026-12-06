import { requirePermission } from "@/utils/guards";
import SubjectsPage from "@/pages/Subjects/SubjectsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/subjects/")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "subjects_directory:manage"),
  component: SubjectsPage,
});
