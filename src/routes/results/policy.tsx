import ResultPolicyPage from "@/pages/Results/ResultPolicyPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/results/policy")({
  beforeLoad: ({ context }) => requirePermission(context.me, "results:policy"),
  component: ResultPolicyPage,
});
