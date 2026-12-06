import { requirePermission } from "@/utils/guards";
import FormsPage from "@/pages/Applications/FormListPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/applications/forms/")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "admission_forms:manage"),
  component: RouteComponent,
});

function RouteComponent() {
  return <FormsPage />;
}
