import { requirePermission } from "@/utils/guards";
import ApplicationEditPage from "@/pages/Applications/ApplicationEditPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/applications/applications/$id")({
  beforeLoad: ({ context }) => requirePermission(context.me, "admissions:read"),
  component: RouteComponent,
});

function RouteComponent() {
  return <ApplicationEditPage />;
}
