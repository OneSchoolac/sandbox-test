import { meQuery } from "@/api/hooks/useMe";
import { requirePermission } from "@/utils/guards";
import InstitutesPage from "@/pages/Institutes/InstitutesPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/institutes/")({
  beforeLoad: async ({ context }) =>
    requirePermission(
      await context.queryClient.ensureQueryData(meQuery),
      "institutes:read"
    ),
  component: InstitutesPage,
});
