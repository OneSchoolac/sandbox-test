import CalendarYearPage from "@/pages/Academic/CalendarYearPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/calendar/$yearId")({
  beforeLoad: ({ context }) => requirePermission(context.me, "classes_subjects:read"),
  component: CalendarYearPage,
});
