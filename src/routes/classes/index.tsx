import { requirePermission } from "@/utils/guards";
import ClassesPage from "@/pages/Academic/ClassesPage";
import {
  classesTabs,
  type ClassesSearch,
  type ClassesTab,
} from "@/pages/Academic/ClassesPage/type";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/classes/")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "classes_subjects:read"),
  validateSearch: (search: Record<string, unknown>): ClassesSearch => ({
    ...(classesTabs.includes(search.tab as ClassesTab) && {
      tab: search.tab as ClassesTab,
    }),
    ...(typeof search.year === "string" && { year: search.year }),
  }),
  component: ClassesPage,
});
