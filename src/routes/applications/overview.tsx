import { requirePermission } from "@/utils/guards";
import ApplicationsPage from "@/pages/Applications/ApplicationListPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/applications/overview")({
  beforeLoad: ({ context }) => requirePermission(context.me, "admissions:read"),
  component: RouteComponent,
});

function RouteComponent() {
  return <ApplicationsPage />;
}
