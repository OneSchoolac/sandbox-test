import ResultPresetsPage from "@/pages/ResultPresets/ResultPresetsPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/result-presets/")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "result_presets:manage"),
  component: ResultPresetsPage,
});
