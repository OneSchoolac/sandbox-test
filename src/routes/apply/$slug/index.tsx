import ApplyPage from "@/pages/Admission/ApplyPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/apply/$slug/")({
  component: ApplyPage,
});
