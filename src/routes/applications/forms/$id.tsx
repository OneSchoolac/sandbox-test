import { requirePermission } from "@/utils/guards";
import SingleFormPage from "@/pages/Applications/SingleFormPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/applications/forms/$id")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "admission_forms:manage"),
  component: RouteComponent,
});

function RouteComponent() {
  return <SingleFormPage />;
}
