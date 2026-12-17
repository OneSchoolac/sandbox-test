import MyFinesPage from "@/pages/Attendance/MyFinesPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/attendance/my-fines")({
  beforeLoad: ({ context }) => requirePermission(context.me, "attendance:record"),
  component: MyFinesPage,
});
