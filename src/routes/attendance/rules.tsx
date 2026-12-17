import AttendanceRulesPage from "@/pages/Attendance/RulesPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/attendance/rules")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "attendance:configure"),
  component: AttendanceRulesPage,
});
