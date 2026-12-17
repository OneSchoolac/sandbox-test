import AttendanceTodayPage from "@/pages/Attendance/TodayPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/attendance/")({
  validateSearch: z.object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .catch(undefined),
  }),
  beforeLoad: ({ context }) => {
    requirePermission(context.me, "attendance:read");
    // Teachers read only their own students: their Attendance is the roll call list.
    if (context.me?.role === "teacher")
      throw redirect({ to: "/attendance/roll-calls" });
  },
  component: AttendanceTodayPage,
});
