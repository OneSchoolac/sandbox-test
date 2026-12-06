import { requirePermission } from "@/utils/guards";
import TeacherProfilePage from "@/pages/Academic/TeacherProfilePage";
import {
  teacherTabs,
  type TeacherProfileSearch,
  type TeacherTab,
} from "@/pages/Academic/TeacherProfilePage/type";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/teachers/$teacherId")({
  beforeLoad: ({ context }) => requirePermission(context.me, "teachers:read"),
  validateSearch: (search: Record<string, unknown>): TeacherProfileSearch =>
    teacherTabs.includes(search.tab as TeacherTab) ? { tab: search.tab as TeacherTab } : {},
  component: TeacherProfilePage,
});
