import RoutinePage from "@/pages/Academic/RoutinePage";
import {
  routineViews,
  type RoutineSearch,
  type RoutineView,
} from "@/pages/Academic/RoutinePage/type";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/routines/")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "routine:read"),
  validateSearch: (search: Record<string, unknown>): RoutineSearch => ({
    view: routineViews.includes(search.view as RoutineView)
      ? (search.view as RoutineView)
      : undefined,
    id: typeof search.id === "string" ? search.id : undefined,
    date:
      typeof search.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search.date)
        ? search.date
        : undefined,
  }),
  component: RoutinePage,
});
