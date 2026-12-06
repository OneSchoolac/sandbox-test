import { meQuery } from "@/api/hooks/useMe";
import { requirePermission } from "@/utils/guards";
import InstituteDetailPage from "@/pages/Institutes/InstituteDetailPage";
import {
  instituteTabs,
  type InstituteDetailSearch,
  type InstituteTab,
} from "@/pages/Institutes/InstituteDetailPage/type";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/institutes/$instituteId")({
  beforeLoad: async ({ context }) =>
    requirePermission(
      await context.queryClient.ensureQueryData(meQuery),
      "institutes:read"
    ),
  validateSearch: (search: Record<string, unknown>): InstituteDetailSearch =>
    instituteTabs.includes(search.tab as InstituteTab)
      ? { tab: search.tab as InstituteTab }
      : {},
  component: InstituteDetailPage,
});
