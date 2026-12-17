import FinesPage from "@/pages/Attendance/FinesPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/attendance/fines")({
  beforeLoad: ({ context }) => requirePermission(context.me, "attendance:fines"),
  component: FinesPage,
});
