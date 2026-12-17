import RollCallsPage from "@/pages/Attendance/RollCallsPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/attendance/roll-calls/")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "attendance:record"),
  component: RollCallsPage,
});
