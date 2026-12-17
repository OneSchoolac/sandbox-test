import RegisterPage from "@/pages/Attendance/RegisterPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/attendance/roll-calls/$key")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "attendance:record"),
  component: RegisterPage,
});
