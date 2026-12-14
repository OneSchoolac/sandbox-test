import CheckResultPage from "@/pages/Results/CheckResultPage";
import { createFileRoute } from "@tanstack/react-router";

// Public result check (PRD 08 R-S1): no login.
export const Route = createFileRoute("/check-result/$slug/")({
  component: CheckResultPage,
});
