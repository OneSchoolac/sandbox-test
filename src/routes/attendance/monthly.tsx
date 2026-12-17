import MonthlySheetPage from "@/pages/Attendance/MonthlySheetPage";
import { isMonth } from "@/components/Attendance/monthly";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/attendance/monthly")({
  beforeLoad: ({ context }) => requirePermission(context.me, "attendance:read"),
  validateSearch: (search: Record<string, unknown>) => ({
    section: typeof search.section === "string" ? search.section : undefined,
    month: isMonth(search.month) ? search.month : undefined,
  }),
  component: MonthlySheetPage,
});
