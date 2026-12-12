import StatusPage from "@/pages/Admission/StatusPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/apply/$slug/status")({
  component: StatusPage,
});
