import MyCalendarPage from "@/pages/Academic/MyCalendarPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/my-calendar/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "calendar:read"),
  component: MyCalendarPage,
});
