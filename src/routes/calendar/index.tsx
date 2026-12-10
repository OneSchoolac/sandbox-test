import CalendarPage from "@/pages/Academic/CalendarPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/calendar/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "classes_subjects:read"),
  component: CalendarPage,
});
